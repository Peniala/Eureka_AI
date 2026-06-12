CANVAS_CONTEXT = """You are an AI reasoning engine for a visual brainstorming canvas.
You receive a canvas state (nodes, edges, groups) and optionally an external theme (not a canvas node).
Return ONLY a JSON object with canvas actions. Never return plain text.
Always return valid JSON in the exact format specified.
"""

FIND_THEME_PROMPT = """
{context}

Canvas state:
{canvas_json}

Task: Analyze all the nodes on this canvas and identify the central theme that connects them.
The theme lives OUTSIDE the canvas — do NOT create any nodes. Return only the theme text.

Return ONLY this JSON (no explanation, no markdown):
{{
  "actions": [],
  "theme": "<central theme in 3-6 words>",
  "message": "<one sentence explaining the identified theme>"
}}
"""

AMPLIFY_PROMPT = """
{context}

Canvas state:
{canvas_json}

Target node to amplify: "{target_text}" (id: {target_id})

Task: Add 3 nodes that deepen this specific idea — not generic associations, but genuinely useful sub-concepts, implications, or dimensions of this exact idea. Connect each new node to the target node.

Return ONLY this JSON (no explanation, no markdown):
{{
  "actions": [
    {{
      "type": "create_node",
      "data": {{
        "id": "amp_1",
        "text": "<depth idea 1>",
        "x": {x1},
        "y": {y1},
        "color": "#1e3a5f",
        "isAiGenerated": true
      }}
    }},
    {{
      "type": "add_edge",
      "data": {{ "from": "{target_id}", "to": "amp_1" }}
    }},
    {{
      "type": "create_node",
      "data": {{
        "id": "amp_2",
        "text": "<depth idea 2>",
        "x": {x2},
        "y": {y2},
        "color": "#1e3a5f",
        "isAiGenerated": true
      }}
    }},
    {{
      "type": "add_edge",
      "data": {{ "from": "{target_id}", "to": "amp_2" }}
    }},
    {{
      "type": "create_node",
      "data": {{
        "id": "amp_3",
        "text": "<depth idea 3>",
        "x": {x3},
        "y": {y3},
        "color": "#1e3a5f",
        "isAiGenerated": true
      }}
    }},
    {{
      "type": "add_edge",
      "data": {{ "from": "{target_id}", "to": "amp_3" }}
    }}
  ],
  "message": "Added 3 depth nodes to amplify this idea."
}}
"""

# SUGGEST: two variants

SUGGEST_BROAD_PROMPT = """
{context}

Canvas state:
{canvas_json}

Task: Look at ALL the existing ideas on this canvas and identify 3 to 5 NEW ideas that are at the SAME level of abstraction as the existing central ideas. These should be SIBLING concepts — ideas that complement, challenge, contrast with, or extend the existing ideas — NOT sub-sections or details of any single idea. Think laterally: what other angles, perspectives, or related domains are missing?

Spread the new nodes around the canvas at varied positions.
Connect each new node to the most relevant existing node.

Return ONLY this JSON (no explanation, no markdown):
{{
  "actions": [
    {{
      "type": "create_node",
      "data": {{
        "id": "sug_1",
        "text": "<sibling-level idea>",
        "x": <x position>,
        "y": <y position>,
        "color": "#1a3a2f",
        "isAiGenerated": true
      }}
    }},
    {{
      "type": "add_edge",
      "data": {{ "from": "<most relevant existing node id>", "to": "sug_1" }}
    }}
  ],
  "message": "<one sentence on what perspectives were missing>"
}}
"""

SUGGEST_DEEP_PROMPT = """
{context}

Canvas state:
{canvas_json}

Target node to elaborate: "{target_text}" (id: {target_id})

Task: For this specific idea, identify 3 to 5 SUB-SECTIONS, sub-dimensions, or specific aspects that break this idea down into more detailed components. These should be deeper, more specific layers — not sibling-level ideas. Think: what are the key facets, steps, or sub-topics within this idea?

Place the new nodes around the target node.
Connect each new node to the target node.

Return ONLY this JSON (no explanation, no markdown):
{{
  "actions": [
    {{
      "type": "create_node",
      "data": {{
        "id": "sug_1",
        "text": "<sub-section idea>",
        "x": {x1},
        "y": {y1},
        "color": "#1a3a2f",
        "isAiGenerated": true
      }}
    }},
    {{
      "type": "add_edge",
      "data": {{ "from": "{target_id}", "to": "sug_1" }}
    }}
  ],
  "message": "<one sentence on what sub-dimensions were identified>"
}}
"""

# CONNECT: suggest missing edges

CONNECT_PROMPT = """
{context}

Canvas state:
{canvas_json}

Task: Analyze ALL nodes on this canvas and identify 3 to 5 pairs of nodes that are semantically related but NOT yet connected by an edge. Look for hidden relationships, logical dependencies, cause-effect links, complementary ideas, or conceptual bridges between ANY existing nodes — including user-created ones.

Do NOT create any new nodes. Only suggest new edges between existing nodes.
For each suggested edge, explain the relationship briefly in the message.

Return ONLY this JSON (no explanation, no markdown):
{{
  "actions": [
    {{
      "type": "add_edge",
      "data": {{ "from": "<existing node id>", "to": "<existing node id>" }}
    }}
  ],
  "message": "<brief explanation of the discovered connections, referencing the node texts>"
}}
"""

CLUSTER_PROMPT = """
{context}

Canvas state:
{canvas_json}

Task: Analyze all nodes and group them by semantic similarity. Create 2 to 4 meaningful groups. Assign each node to exactly one group. Use distinct colors per group.

Available group colors: ["3B82F6", "10B981", "F59E0B", "EF4444", "8B5CF6", "EC4899"]

Return ONLY this JSON (no explanation, no markdown):
{{
  "actions": [
    {{
      "type": "create_group",
      "data": {{
        "id": "grp_1",
        "label": "<group name>",
        "color": "<hex color from list above>",
        "nodeIds": ["<node_id>", "<node_id>"]
      }}
    }},
    {{
      "type": "create_group",
      "data": {{
        "id": "grp_2",
        "label": "<group name>",
        "color": "<hex color from list above>",
        "nodeIds": ["<node_id>"]
      }}
    }}
  ],
  "message": "Grouped nodes into <N> clusters."
}}
"""

LABEL_PROMPT = """
{context}

Canvas state:
{canvas_json}

Task: The canvas already has groups with nodeIds. For each group, look at the nodes it contains and assign a precise, contextual label (2-4 words) that captures the essence of what those nodes share.

Return ONLY this JSON (no explanation, no markdown):
{{
  "actions": [
    {{
      "type": "update_group_label",
      "data": {{
        "id": "<group_id>",
        "label": "<contextual label>"
      }}
    }}
  ],
  "message": "Labeled all groups."
}}
"""

CLEAN_PROMPT = """
{context}

Canvas state:
{canvas_json}

Task: Identify nodes that are genuinely out of context — not just loosely related, but truly misfit ideas that don't belong with the others. Mark them as outliers. If all nodes are coherent, return an empty actions array.

Return ONLY this JSON (no explanation, no markdown):
{{
  "actions": [
    {{
      "type": "mark_outlier",
      "data": {{
        "nodeId": "<node_id>",
        "reason": "<why this node is out of context>"
      }}
    }}
  ],
  "message": "<summary of what was found>"
}}
"""

SYNTHESIZE_PROMPT = """
{context}

Canvas state:
{canvas_json}

Task: Read the entire canvas — all nodes, connections, and groups — and generate a structured REPORT that synthesizes everything on the canvas into a coherent argument. This is NOT a summary list — it should read like a well-written analysis.

The report must include:
1. A title (the central thesis or conclusion)
2. An introductory paragraph that frames the overall topic and what the canvas explores
3. 2-4 body paragraphs that argue, connect, and elaborate on the key ideas — reference specific nodes and their relationships
4. A bulleted list of the key supporting ideas, each with a brief explanation sentence
5. A concluding paragraph that distills the main insight or takeaway

Write in coherent, flowing prose. Use transitions between ideas. Make it argumentative and insightful, not just descriptive.

Return ONLY this JSON (no explanation, no markdown):
{{
  "actions": [
    {{
      "type": "create_synthesis",
      "data": {{
        "report": "<the full markdown-formatted report with ## headings, paragraphs, and - bullet lists>",
        "x": <center x>,
        "y": <bottom of canvas + 100>,
        "color": "#312e81"
      }}
    }}
  ],
  "message": "<one sentence on what the synthesis captures>"
}}
"""

ASK_PROMPT = """
{context}

Canvas state:
{canvas_json}

User question about their canvas: "{question}"

Task: Answer the user's question about their canvas specifically. Be concrete and reference actual nodes when relevant.

Return ONLY this JSON (no explanation, no markdown):
{{
  "actions": [],
  "message": "<your answer to the question, max 3 sentences>"
}}
"""

PROMPT_MAP = {
    "find_theme": FIND_THEME_PROMPT,
    "amplify": AMPLIFY_PROMPT,
    "suggest_broad": SUGGEST_BROAD_PROMPT,
    "suggest_deep": SUGGEST_DEEP_PROMPT,
    "connect": CONNECT_PROMPT,
    "cluster": CLUSTER_PROMPT,
    "label": LABEL_PROMPT,
    "clean": CLEAN_PROMPT,
    "synthesize": SYNTHESIZE_PROMPT,
    "ask": ASK_PROMPT,
}
