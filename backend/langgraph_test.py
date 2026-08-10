import os
from typing import TypedDict

from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langgraph.graph import StateGraph, START, END


# .env se API key le rahe hain
load_dotenv()

# Groq ke LLM se connection
llm = ChatGroq(
    model="llama-3.3-70b-versatile",
    api_key=os.getenv("GROQ_API_KEY")
)


# Ye data graph ke different steps ke beech jayega
class ComplaintState(TypedDict):
    complaint: str
    analysis: str


# Complaint ko AI se analyze karwa rahe hain
def analyze_complaint(state: ComplaintState):

    complaint = state["complaint"]

    prompt = f"""
    Analyze this pharmaceutical customer complaint.

    Complaint:
    {complaint}

    Tell me briefly:
    1. What is the complaint about?
    2. Does it look serious?
    3. What should the company check next?
    """

    response = llm.invoke(prompt)

    return {
        "analysis": response.content
    }


# LangGraph ka workflow bana rahe hain
graph = StateGraph(ComplaintState)

# AI wala step add kar rahe hain
graph.add_node("analyze_complaint", analyze_complaint)

# Workflow ka order set kar rahe hain
graph.add_edge(START, "analyze_complaint")
graph.add_edge("analyze_complaint", END)

# Graph ko run karne ke liye ready kar rahe hain
app = graph.compile()


# Abhi ek dummy complaint se test kar rahe hain
result = app.invoke({
    "complaint": "Customer reports that several tablets in a batch were broken when the package was opened.",
    "analysis": ""
})


print("\nAI ANALYSIS:")
print(result["analysis"])