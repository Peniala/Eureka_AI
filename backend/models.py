from pydantic import BaseModel, ConfigDict, Field
from typing import List, Optional, Any, Dict


class Node(BaseModel):
    id: str
    text: str
    x: float
    y: float
    color: Optional[str] = "#1a1a24"
    group: Optional[str] = None
    isAiGenerated: bool = False
    isOutlier: bool = False


class Edge(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    from_node: str = Field(alias="from")
    to_node: str = Field(alias="to")


class Group(BaseModel):
    id: str
    label: str
    color: str
    nodeIds: List[str]


class CanvasState(BaseModel):
    nodes: List[Node] = []
    edges: List[Edge] = []
    groups: List[Group] = []


class ActionRequest(BaseModel):
    action: str  # find_theme , amplify , suggest , connect , cluster , label , clean , synthesize , ask
    canvas: CanvasState
    theme: Optional[str] = None
    target_node_id: Optional[str] = None  # for amplify
    question: Optional[str] = None        # for ask


# AI returns a list of canvas actions
class AIAction(BaseModel):
    type: str  # create_node , add_edge , create_group , mark_outlier , create_synthesis , set_theme
    data: Dict[str, Any]


class AIResponse(BaseModel):
    actions: List[AIAction]
    message: Optional[str] = None
    theme: Optional[str] = None
