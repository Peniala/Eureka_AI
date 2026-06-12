import os
import json
import math
#from openai import AsyncOpenAI
from groq import AsyncGroq
#from google.generativeai import genai
from dotenv import load_dotenv
from models import CanvasState, ActionRequest
from prompts import PROMPT_MAP, CANVAS_CONTEXT

load_dotenv()

## OpenAI
# client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))

## Groq
client = AsyncGroq(api_key=os.getenv("GROQ_API_KEY"))

## Google
# client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))


def serialize_canvas(canvas: CanvasState, theme: str | None = None) -> str:
    # Serialize canvas to a clean JSON string for the prompt
    data: dict = {}
    if theme:
        data["theme"] = theme
    data.update({
        "nodes": [
            {
                "id": n.id,
                "text": n.text,
                "x": round(n.x),
                "y": round(n.y),
                "group": n.group,
            }
            for n in canvas.nodes
        ],
        "edges": [
            {"id": e.id, "from": e.from_node, "to": e.to_node}
            for e in canvas.edges
        ],
        "groups": [
            {"id": g.id, "label": g.label, "color": g.color, "nodeIds": g.nodeIds}
            for g in canvas.groups
        ],
    })
    return json.dumps(data, indent=2)


def get_canvas_center(canvas: CanvasState) -> tuple[float, float]:
    if not canvas.nodes:
        return 400, 300
    xs = [n.x for n in canvas.nodes]
    ys = [n.y for n in canvas.nodes]
    return sum(xs) / len(xs), sum(ys) / len(ys)


def get_amplify_positions(target_x: float, target_y: float) -> list[tuple[float, float]]:
    # Generate 3 positions around a target node
    radius = 200
    return [
        (target_x + radius * math.cos(math.radians(a)),
         target_y + radius * math.sin(math.radians(a)))
        for a in [330, 90, 210]
    ]


def get_suggest_positions(target_x: float, target_y: float, count: int = 5) -> list[tuple[float, float]]:
    # Generate positions spread around a target node for suggest-deep
    radius = 220
    angles = [i * (360 / count) for i in range(count)]
    return [
        (target_x + radius * math.cos(math.radians(a)),
         target_y + radius * math.sin(math.radians(a)))
        for a in angles
    ]


async def run_ai_action(request: ActionRequest) -> dict:
    action = request.action
    canvas = request.canvas
    canvas_json = serialize_canvas(canvas, request.theme)
    cx, cy = get_canvas_center(canvas)

    # Route suggest to the correct prompt variant
    if action == "suggest":
        if request.target_node_id:
            target = next((n for n in canvas.nodes if n.id == request.target_node_id), None)
            if not target:
                return {"actions": [], "message": "Target node not found."}
            positions = get_suggest_positions(target.x, target.y)
            template = PROMPT_MAP["suggest_deep"]
            prompt = template.format(
                context=CANVAS_CONTEXT,
                canvas_json=canvas_json,
                target_text=target.text,
                target_id=target.id,
                x1=round(positions[0][0]), y1=round(positions[0][1]),
                x2=round(positions[1][0]), y2=round(positions[1][1]),
                x3=round(positions[2][0]), y3=round(positions[2][1]),
                x4=round(positions[3][0]), y4=round(positions[3][1]),
                x5=round(positions[4][0]), y5=round(positions[4][1]),
            )
        else:
            template = PROMPT_MAP["suggest_broad"]
            prompt = template.format(
                context=CANVAS_CONTEXT,
                canvas_json=canvas_json,
            )
    elif action not in PROMPT_MAP:
        return {"actions": [], "message": f"Unknown action: {action}"}
    else:
        template = PROMPT_MAP[action]

        # Build prompt with context-specific variables
        if action == "amplify" and request.target_node_id:
            target = next((n for n in canvas.nodes if n.id == request.target_node_id), None)
            if not target:
                return {"actions": [], "message": "Target node not found."}
            positions = get_amplify_positions(target.x, target.y)
            prompt = template.format(
                context=CANVAS_CONTEXT,
                canvas_json=canvas_json,
                target_text=target.text,
                target_id=target.id,
                x1=round(positions[0][0]), y1=round(positions[0][1]),
                x2=round(positions[1][0]), y2=round(positions[1][1]),
                x3=round(positions[2][0]), y3=round(positions[2][1]),
            )
        elif action == "ask" and request.question:
            prompt = template.format(
                context=CANVAS_CONTEXT,
                canvas_json=canvas_json,
                question=request.question,
            )
        else:
            prompt = template.format(
                context=CANVAS_CONTEXT,
                canvas_json=canvas_json,
            )

    ## OpenAI
    # response = await client.chat.completions.create(
    #     model="gpt-4o-mini",
    #     messages=[{"role": "user", "content": prompt}],
    #     temperature=0.7,
    #     max_tokens=2000,
    #     response_format={"type": "json_object"},
    # )

    ## Groq
    response = await client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.7,
        max_tokens=4000,
        response_format={"type": "json_object"},
    )

    raw = response.choices[0].message.content or "{}"

    ## Google
    # response = await asyncio.to_thread(
    #     model_client.generate_content,
    #     prompt,
    #     generation_config=genai.GenerationConfig(
    #         response_mime_type="application/json"
    #     )
    # )

    # raw = response.text

    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return {"actions": [], "message": "AI returned invalid JSON."}
