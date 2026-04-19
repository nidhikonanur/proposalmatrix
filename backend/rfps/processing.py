from __future__ import annotations

import logging
import os
import threading

from rfps.service import process_rfp

logger = logging.getLogger(__name__)


def get_processing_mode() -> str:
    mode = os.getenv("RFP_PROCESSING_MODE", "inline").strip().lower()
    if mode in {"inline", "thread"}:
        return mode

    logger.warning(
        "Unsupported RFP_PROCESSING_MODE=%s. Falling back to inline processing.",
        mode,
    )
    return "inline"


def schedule_rfp_processing(rfp_id: str) -> str:
    mode = get_processing_mode()
    if mode == "thread":
        threading.Thread(target=process_rfp, args=(rfp_id,), daemon=True).start()
        return mode

    process_rfp(rfp_id)
    return "inline"
