# Road Damage Computer Vision Model Integration Guide

This guide describes how to configure, plug in, and run real computer vision models for automated road damage and pothole detection within **NAMMA VOICE (நம்ம குரல்)**.

---

## 1. Architectural Philosophy & Honesty Policy

In accordance with Section 4 of the Master Specification:
- **No Synthetic AI Output:** NAMMA VOICE **never invents fake confidence scores** or claims that an AI model has processed an image when weights are absent.
- **Pluggable Architecture:** A production-ready integration interface is implemented in `backend/app/services/detection_service.py` and exposed via `/api/v1/detection/detect` and `/api/v1/detection/status`.
- **Honest Fallback State:** When no weights file is configured, the service responds with `model_available: false` and `status: "model_not_configured"`. The frontend gracefully renders an informative guidance notice, allowing citizens to select and confirm the damage category and severity directly.

---

## 2. Supported Road Damage Categories

The system is configured to support the following 5 road damage categories:

| Enum ID | Category Name (EN) | Category Name (TA) | Symbol | Primary Impact |
| :--- | :--- | :--- | :---: | :--- |
| `POTHOLE` | Pothole | சாலைக் குழி | ⬤ | Wheel deflection, suspension damage, two-wheeler skidding |
| `CRACKED_ROAD` | Cracked Road | விரிசல் அடைந்த சாலை | ⚡ | Pavement fatigue, alligator cracking, water ingress |
| `BROKEN_SURFACE` | Broken Surface | உடைந்த தளம் | ■ | Edge chipping, unpaved raveling, eroded shoulder |
| `WATERLOGGING` | Waterlogging | தேங்கிய மழைநீர் | 💧 | Subgrade softening, hidden potholes, hydroplaning hazard |
| `OTHER_ROAD_DAMAGE` | Other Road Damage | பிற சாலைப் பாதிப்புகள் | ▲ | Manhole depression, road subsidence, trench unpaved |

---

## 3. Image Preprocessing & Security Validation

Before any model receives an image, the backend runs strict validation in `detection_service.py`:
1. **MIME & Header Verification:** Image format verified via Pillow (`PIL.Image.verify()`). Allowed formats: `JPEG`, `PNG`, `WEBP`.
2. **File Size Guard:** Enforced 5MB maximum (`MAX_UPLOAD_SIZE = 5 * 1024 * 1024`).
3. **Dimension Normalization:** Images converted to RGB and resized to standard input dimensions (e.g., $640 \times 640$ pixels for YOLO / $224 \times 224$ for ResNet/MobileNet) with normalized tensors ($[0.0, 1.0]$ with ImageNet mean and std).

---

## 4. How to Plug In a Real Model (Step-by-Step)

### Option A: ONNX Runtime (Recommended for Production & Windows)
1. Train or export your road damage model to ONNX format:
   ```bash
   # Example: Export YOLOv8 road damage weights to ONNX
   yolo export model=yolov8n-road-damage.pt format=onnx imgsz=640
   ```
2. Place the weights file in `backend/models/`:
   ```
   backend/models/road_damage_detector.onnx
   ```
3. Set the environment variable in `backend/.env`:
   ```env
   ROAD_DAMAGE_MODEL_PATH=models/road_damage_detector.onnx
   ```
4. Install `onnxruntime` in the backend virtual environment:
   ```powershell
   backend\venv\Scripts\pip install onnxruntime
   ```
5. Restart the backend:
   ```powershell
   .\start-backend.ps1
   ```
   The `/api/v1/detection/status` endpoint will now return `model_available: true`.

### Option B: PyTorch / TorchScript
1. Save your TorchScript traced model:
   ```python
   torch.jit.save(traced_model, "backend/models/road_damage.pt")
   ```
2. Set `ROAD_DAMAGE_MODEL_PATH=models/road_damage.pt` in `.env`.
3. In `detection_service.py`, enable the PyTorch inference block:
   ```python
   import torch
   model = torch.jit.load(model_path)
   model.eval()
   with torch.no_grad():
       output = model(input_tensor)
   ```

---

## 5. Endpoints Reference

### 1. `GET /api/v1/detection/status`
Returns model availability, path configuration, and supported damage classes.

**Response (Unconfigured):**
```json
{
  "model_available": false,
  "model_path": null,
  "supported_categories": ["POTHOLE", "CRACKED_ROAD", "BROKEN_SURFACE", "WATERLOGGING", "OTHER_ROAD_DAMAGE"],
  "message": "Model weights unconfigured. Manual category confirmation is enabled."
}
```

### 2. `GET /api/v1/detection/categories`
Returns metadata, symbols, Tamil titles, and descriptions for all supported categories.

### 3. `POST /api/v1/detection/detect`
Accepts `multipart/form-data` with an image file (`file`).
Returns real detection predictions or `model_not_configured` without fabrication.

---

## 6. Separation of Concerns: AI vs Reporter vs Moderator

| Concept | Who / What Defines It | Stored In |
| :--- | :--- | :--- |
| **AI Prediction** | Computer Vision Model (when weights loaded) | `ai_detected_category`, `ai_confidence` |
| **Citizen Confirmation** | Reporting Resident / User | `damage_type`, `user_confirmed_category`, `severity` |
| **Moderator Verification** | Authorized Municipal Official / Moderator | `verification_status` (`PENDING`, `VERIFIED`, `REJECTED`) |

This separation ensures accountability, data integrity, and fraud prevention throughout the municipal repair lifecycle.

