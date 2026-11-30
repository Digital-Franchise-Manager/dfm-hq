from fastapi import APIRouter, HTTPException
from backend.dfm.franchises.models import FranchiseIdentityCreate

router = APIRouter(prefix="/api/dfm/franchises", tags=["Franchise Identity"])

_NOT_IMPLEMENTED_DETAIL = (
    "Franchise identity onboarding is not connected to the authenticated "
    "application API, private persistence layer or asset storage. "
    "No identity pack has been created."
)


@router.post("/onboard")
async def create_franchise_identity(payload: FranchiseIdentityCreate):
    """Fail closed until authenticated identity and durable storage are wired.

    The legacy FastAPI router is not part of the deployed TypeScript API
    boundary. Do not trust payload.user_id as an authenticated principal and
    do not return mock storage paths as if assets had been persisted.
    """
    del payload
    raise HTTPException(status_code=501, detail=_NOT_IMPLEMENTED_DETAIL)


@router.post("/{franchise_id}/regenerate")
async def regenerate_identity_pack(franchise_id: str):
    """Fail closed until franchise ownership and persisted limits are enforced."""
    del franchise_id
    raise HTTPException(status_code=501, detail=_NOT_IMPLEMENTED_DETAIL)
