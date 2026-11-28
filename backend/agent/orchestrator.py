from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from backend.agent.planner import OperationPlanner
from backend.execution.executor import OperationExecutor
from backend.agent.schema_reader import SchemaReader

class AgentOrchestrator:
    """
    Coordinates the 17-step agent workflow:
    User Prompt -> Intent -> Entity Extraction -> Live Schema Reading -> 
    Entity Resolution -> Clarification Checks -> Structured Plan Generation -> 
    User Approval -> Controlled Transactional Execution -> Post-Execution Verification ->
    Conversational Output & Audit Logging.
    """

    @staticmethod
    def process_message(db: Session, message: str) -> Dict[str, Any]:
        # 1. Create plan and structured preview
        plan = OperationPlanner.create_plan(db, message)
        
        # Build immediate conversational assistant message based on plan state
        if plan["clarification_prompt"]:
            assistant_reply = plan["clarification_prompt"]
        elif plan["can_execute"]:
            if plan["intent"] == "CREATE_CUSTOMER":
                assistant_reply = f"I've prepared a customer record for {plan['summary'].replace('Create customer record for ', '')}. Please review and approve it."
            elif plan["intent"] == "RECORD_PAYMENT":
                assistant_reply = "I've prepared the payment update. Please review and approve it."
            else:
                calcs = plan["calculations"]
                cust_name = plan["customer"]["name"] if plan["customer"] else "the customer"
                assistant_reply = (
                    f"I've prepared a structured operation plan for {cust_name}: "
                    f"{len(plan['items'])} items totaling ₹{calcs['total_amount']:,.2f} "
                    f"with advance payment ₹{calcs['payment_amount']:,.2f}. "
                    f"Please review the task preview on the right and approve to execute."
                )
        else:
            assistant_reply = plan["summary"]

        return {
            "conversation_id": "conv-default",
            "assistant_reply": assistant_reply,
            "plan": plan
        }

    @staticmethod
    def execute_plan(db: Session, plan_id: str, approved: bool) -> Dict[str, Any]:
        return OperationExecutor.execute_plan(db, plan_id, approved)
