"""Pydantic models for all SentinelEdge Hub API contracts."""

from pydantic import BaseModel, ConfigDict, Field


class FederatedUpdate(BaseModel):
    """Edge device submits this after local training.
    
    Privacy guarantee: extra fields are forbidden. Raw audio, transcripts,
    phone numbers, and other PII cannot be attached to this payload.
    """

    model_config = ConfigDict(extra="forbid")

    device_id: str = Field(
        ..., description="Anonymous device identifier, rotated monthly"
    )
    model_version: int = Field(
        ..., description="Global model version the device was running"
    )
    language: str = Field(
        default="en", description="Target model language ('en' or 'vi')"
    )
    feature_schema: str = Field(
        default="sentiment_and_tactics_v1", description="Feature schema identifier"
    )
    vocabulary_hash: str | None = Field(
        default=None, description="Optional hash of TF-IDF vocabulary to ensure compatibility"
    )
    gradient_delta: list[float] = Field(
        ..., description="Model weight differences (DP-noised)"
    )
    feature_importances: list[float] = Field(
        ..., description="Per-feature importance scores (DP-noised)"
    )
    n_samples: int = Field(
        ..., ge=1, description="Number of local training samples used"
    )
    dp_epsilon: float = Field(
        ..., gt=0, description="Privacy budget spent"
    )
    dp_sigma: float = Field(
        ..., gt=0, description="Noise standard deviation applied"
    )


class AggregationResponse(BaseModel):
    """Hub returns this after aggregation round."""

    model_version: int
    language: str = Field(
        default="en", description="Model language ('en' or 'vi')"
    )
    model_delta: str = Field(
        ..., description="Base64-encoded compressed weight delta"
    )
    signature: str = Field(
        ..., description="Ed25519 signature (hex)"
    )
    n_contributing_devices: int
    round_accuracy: float


class ModelVersionInfo(BaseModel):
    """Lightweight model version metadata."""

    model_version: int
    language: str = Field(
        default="en", description="Model language ('en' or 'vi')"
    )
    created_at: str
    n_contributing_devices: int
    round_accuracy: float


class GlobalMetrics(BaseModel):
    """Aggregated global metrics -- no per-device data exposed."""

    total_rounds: int
    current_model_version: int
    current_accuracy: float
    total_contributing_devices: int
    accuracy_history: list[float]
    language: str = Field(
        default="en", description="Model language ('en' or 'vi')"
    )


class RoundStatus(BaseModel):
    """Status of the current federated learning round."""

    round_id: int
    language: str = Field(
        default="en", description="Target language of this federated round ('en' or 'vi')"
    )
    status: str = Field(
        ..., description='One of: "collecting", "aggregating", "complete"'
    )
    updates_received: int
    min_updates_required: int
    model_version: int


class DeviceRegistration(BaseModel):
    """Request body for device registration."""

    device_id: str


class DeviceRegistrationResponse(BaseModel):
    """Response after successful device registration."""

    api_key: str
    device_id: str
