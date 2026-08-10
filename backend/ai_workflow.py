"""this the original langgraph structure i created which would start the workflow
 then extraact info and assess risk and end"""
import os
from typing import TypedDict

from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langgraph.graph import StateGraph, START, END

load_dotenv()

llm = ChatGroq(
    model="llama-3.3-70b-versatile",
    api_key=os.getenv("GROQ_API_KEY")
)


class ComplaintState(TypedDict):
    complaint: str
    extracted_info: str
    completeness: str
    risk_assessment: str
    risk_level: str


def extract_information(state: ComplaintState):
    complaint = state["complaint"]

    prompt = f"""
    You are helping a pharmaceutical quality management system.

    Analyze the following customer complaint and extract the important
    information in a simple format.

    Complaint:
    {complaint}

    Extract:
    - Product
    - Batch number
    - Complaint description
    - Customer
    - Date
    - Quantity affected

    If something is not available, write "Not provided".
    """

    response = llm.invoke(prompt)

    return {
        "extracted_info": response.content
    }


def check_completeness(state: ComplaintState):
    information = state["extracted_info"]

    prompt = f"""
    Check whether this pharmaceutical customer complaint contains
    enough information for further investigation.

    Information:
    {information}

    Give:
    1. Completeness percentage
    2. Missing information
    3. Short explanation
    """

    response = llm.invoke(prompt)

    return {
        "completeness": response.content
    }

def assess_risk(state: ComplaintState):
    information = state["extracted_info"]

    prompt = f"""
Assess the risk of this pharmaceutical customer complaint.

Information:
{information}

Classify the complaint as exactly one of:
- HIGH
- MEDIUM
- LOW

Give:
1. Risk level
2. Reason
3. Recommended next action

Start your response with exactly:
Risk Level: HIGH
or
Risk Level: MEDIUM
or
Risk Level: LOW

Keep the answer concise.
"""

    response = llm.invoke(prompt)
    text = response.content

    if "Risk Level: HIGH" in text:
        risk_level = "High"
    elif "Risk Level: LOW" in text:
        risk_level = "Low"
    else:
        risk_level = "Medium"

    return {
        "risk_assessment": text,
        "risk_level": risk_level
    }


graph = StateGraph(ComplaintState)

graph.add_node("extract_information", extract_information)
graph.add_node("check_completeness", check_completeness)
graph.add_node("assess_risk", assess_risk)

graph.add_edge(START, "extract_information")
graph.add_edge("extract_information", "check_completeness")
graph.add_edge("check_completeness", "assess_risk")
graph.add_edge("assess_risk", END)

app = graph.compile()

