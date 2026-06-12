# EurekaAI

EurekaAI is an interactive, AI-augmented visual brainstorming canvas. It bridges the gap between freeform human thought mapping and structured semantic reasoning. The application lets you place cards on an infinite plane, zoom and pan, group them into clusters, and invoke advanced Large Language Model actions that interact directly with the layout and structure of your ideas.

---

## Key Features

### 1. Dynamic Infinite Canvas
*   Double-click to create new idea cards anywhere.
*   Drag cards freely, group them, and connect them with interactive bezier curves.
*   Pan and zoom smoothly using mouse wheel, spacebar shortcut, or drag gestures.

### 2. Context-Aware "Suggest" (Broadening vs. Deepening)
*   **Without selection**: Clicking **Suggest** acts as a lateral ideator. It analyzes the canvas and spawns new sibling-level ideas at the same abstraction tier.
*   **With selection**: Clicking **Suggest** (displays as *Approfondir — ajouter des sous-dimensions*) acts as a vertical breakdown tool. It analyzes the selected concept and generates detailed sub-sections around it.

### 3. Connect Action (Semantic Relinking)
*   Scans the coordinate plane and semantic meanings of all active ideas.
*   Discovers missing conceptual links or dependencies and connects existing nodes with new edges, without adding clutter or spawning new nodes.

### 4. Richer Synthesize
*   Parses the entire graph topology to compose a structured, multi-paragraph markdown analysis (complete with titles, body paragraphs, and itemized supporting arguments).
*   Displays the summary inside a modal overlay, with a one-click action to download the result as a `.md` document.

### 5. Export as High-Resolution PNG
*   Calculates the absolute bounding boundaries of all cards.
*   Renders and downloads a cropped, high-resolution PNG image of the brainstorming board using `html2canvas`.

---

## Technology Stack

*   **Frontend**: React 18, TypeScript, Vite, Vanilla CSS, Tailwind CSS, Lucide Icons, `@panzoom/panzoom`, `html2canvas`.
*   **Backend**: FastAPI (Python 3.10+), Pydantic schemas, Uvicorn server.
*   **AI Engine**: Configured to run on the **Groq API** (`llama-3.3-70b-versatile`) for high-throughput JSON actions and low latency, avoiding OpenAI quota restrictions.

---

## Installation & Setup

### Prerequisites
Make sure you have the following installed on your machine:
*   [Node.js](https://nodejs.org/) (v18 or higher)
*   [Python](https://www.python.org/) (v3.10 or higher)

---

### 1. Backend Server Setup

1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```

2.  Create and activate a virtual environment:
    ```bash
    python3 -m venv .venv
    source .venv/bin/activate
    ```

3.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```

4.  Configure environment variables:
    Create a file named `.env` in the `backend/` directory and configure your API keys:
    ```env
    GROQ_API_KEY=your_groq_api_key_here
    ```

5.  Run the development FastAPI server:
    ```bash
    uvicorn main:app --reload
    ```
    The server will run on `http://localhost:8000`.

---

### 2. Frontend client Setup

1.  Navigate to the frontend directory:
    ```bash
    cd frontend
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

3.  Start the Vite local development server:
    ```bash
    npm run dev
    ```
    The app will start on `http://localhost:5173`. Open this URL in your browser to start brainstorming!

---

## Project Structure

```
├── backend/
│   ├── main.py            # FastAPI routes, CORS middleware
│   ├── ai_engine.py       # LLM generation & coordinate calculations
│   ├── models.py          # Pydantic schema validation
│   ├── prompts.py         # AI Prompt templates (JSON outputs enforced)
│   ├── requirements.txt   # Python packages
│   └── .env               # API Configuration (local environment)
│
├── frontend/
│   ├── src/
│   │   ├── components/    # Canvas, AISidebar, EdgeLayer, GroupLayer, NodeCard
│   │   ├── hooks/         # useCanvasState.ts (reducer & persistence)
│   │   ├── services/      # API communication methods
│   │   ├── App.tsx        # Main layout, synthesise modal, image export
│   │   └── types.ts       # TypeScript definitions
│   ├── package.json       # Node dependency checklist
│   └── index.html         # HTML root page
│
└── README.md              # Setup & feature manual
```

---

## Deep-Dive Architecture
For a deep dive into the mathematical placement coordinates (centroid, radial offsets), prompt templates, and Pydantic serialization strategies, please check out the [EurekaAI Architectural Report](file:///home/peniala/Project/eureka_ai/docs/project_report.md).
