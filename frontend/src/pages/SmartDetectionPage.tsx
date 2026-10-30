import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Camera,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Info,
  ShieldAlert,
  ArrowRight,
  Eye,
  X,
  FileCheck,
  Check
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { detectionApi, issuesApi, uploadsApi, categoriesApi } from '../services/api';
import { DetectionResult, DetectionCategory, DamageType, IssuePriority, LocationPrecision } from '../types';
import { ReportLocationPicker } from '../components/ReportLocationPicker';

export const SmartDetectionPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();

  // Multi-step State: 1. upload -> 2. review -> 3. location -> 4. submitted
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // File & Preview State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [uploadedRemoteUrl, setUploadedRemoteUrl] = useState<string | null>(null);

  // Camera Live Capture State
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Detection & Category Confirmation State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [detectionResult, setDetectionResult] = useState<DetectionResult | null>(null);
  const [confirmedDamageType, setConfirmedDamageType] = useState<DamageType>('POTHOLE');
  const [confirmedSeverity, setConfirmedSeverity] = useState<IssuePriority>('HIGH');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number>(1);
  const [isAnonymous, setIsAnonymous] = useState(false);

  // Location State
  const [locationData, setLocationData] = useState<{
    latitude?: number;
    longitude?: number;
    locationType: LocationPrecision;
    locationAccuracy?: number;
    landmark?: string;
  }>({
    latitude: 13.0827,
    longitude: 80.2707,
    locationType: 'MANUAL_MAP',
  });
  const [isLocationConfirmed, setIsLocationConfirmed] = useState(false);

  // Persistence State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [persistedReport, setPersistedReport] = useState<any>(null);

  useEffect(() => {
    // Fetch categories
    categoriesApi.list().then((cats: any[]) => {
      const roadCat = cats.find((c: any) => c.slug === 'roads-and-potholes') || cats[0];
      if (roadCat) setCategoryId(roadCat.id);
    });
  }, []);

  // Clean up WebRTC camera on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // WebRTC Camera Controls
  const startCamera = async () => {
    setIsCameraActive(true);
    setSubmissionError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      setIsCameraActive(false);
      setSubmissionError(`Camera access denied or unavailable: ${err.message}. Please use file upload instead.`);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const capturePhotoFromCamera = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], `road_capture_${Date.now()}.jpg`, { type: 'image/jpeg' });
        stopCamera();
        processSelectedImage(file);
      }
    }, 'image/jpeg', 0.9);
  };

  // Image validation and preview
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    processSelectedImage(files[0]);
  };

  const processSelectedImage = async (file: File) => {
    // 1. Validate file type
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setSubmissionError('Invalid file type. Please upload a JPEG, PNG, or WebP road photo.');
      return;
    }

    // 2. Validate file size (max 5MB)
    const maxSizeBytes = 5 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      setSubmissionError('File is too large. Road images must be 5MB or smaller.');
      return;
    }

    setSubmissionError(null);
    setSelectedFile(file);
    const localUrl = URL.createObjectURL(file);
    setImagePreviewUrl(localUrl);

    // Default title based on timestamp
    setTitle(`Road Surface Hazard Report (${new Date().toLocaleDateString()})`);
    setDescription('Reported through NAMMA VOICE Smart Camera Detection system.');

    // Step into review and trigger detection API
    setCurrentStep(2);
    runModelAnalysis(file);
  };

  // Call detection endpoint
  const runModelAnalysis = async (file: File) => {
    setIsAnalyzing(true);
    setSubmissionError(null);
    try {
      // 1. Run detection inference endpoint
      const result: DetectionResult = await detectionApi.detect(file);
      setDetectionResult(result);

      // If genuine model returned prediction, prefill user choice
      if (result.prediction) {
        setConfirmedDamageType(result.prediction as DamageType);
      } else {
        setConfirmedDamageType('POTHOLE');
      }

      // 2. Upload file to storage in parallel
      const uploadRes = await uploadsApi.uploadImage(file);
      setUploadedRemoteUrl(uploadRes.file_url);
    } catch (err: any) {
      console.warn('Detection call note:', err.message);
      // Fallback: Model interface allows citizen manual confirmation
      setDetectionResult({
        status: 'model_not_configured',
        model_available: false,
        supported_categories: [
          { id: 'POTHOLE', name: 'Pothole', name_ta: 'சாலைக் குழி', name_hi: 'सड़क का गड्ढा', description: 'Depression in road surface' },
          { id: 'CRACKED_ROAD', name: 'Cracked Road', name_ta: 'விரிசல் விழுந்த சாலை', name_hi: 'दरार वाली सड़क', description: 'Longitudinal or fatigue cracks' },
          { id: 'BROKEN_SURFACE', name: 'Broken Road Surface', name_ta: 'உடைந்த சாலை மேற்பரப்பு', name_hi: 'टूटी सड़क की सतह', description: 'Loose gravel, raveling, broken asphalt' },
          { id: 'WATERLOGGING', name: 'Waterlogging', name_ta: 'தண்ணீர் தேங்குதல்', name_hi: 'जलभराव', description: 'Standing water covering pavement' },
          { id: 'OTHER_ROAD_DAMAGE', name: 'Other Road Damage', name_ta: 'மற்ற சாலைப் பாதிப்பு', name_hi: 'अन्य सड़क क्षति', description: 'Manhole protrusion or cavity' },
        ],
        message: 'Computer vision model not configured. Please manually confirm road damage category.',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Submit report to database
  const handleSubmitReport = async () => {
    if (!isAuthenticated) {
      navigate('/login?redirect=/detect');
      return;
    }

    if (!isLocationConfirmed) {
      setSubmissionError('Please confirm the geographic location before submitting the report.');
      return;
    }

    setIsSubmitting(true);
    setSubmissionError(null);

    try {
      const payload = {
        title: title.trim() || `${confirmedDamageType} on Public Roadway`,
        description: description.trim() || `Confirmed ${confirmedDamageType} with severity ${confirmedSeverity}.`,
        category_id: categoryId,
        damage_type: confirmedDamageType,
        priority: confirmedSeverity,
        severity: confirmedSeverity,
        ai_detected_category: detectionResult?.prediction || null,
        ai_confidence: detectionResult?.confidence || null,
        user_confirmed_category: confirmedDamageType,
        address: locationData.landmark || 'Identified via Map Location Picker',
        locality: 'Chennai',
        city: 'Chennai',
        latitude: locationData.latitude,
        longitude: locationData.longitude,
        location_type: locationData.locationType,
        location_accuracy: locationData.locationAccuracy,
        landmark: locationData.landmark,
        is_anonymous: isAnonymous,
        attachment_urls: uploadedRemoteUrl ? [uploadedRemoteUrl] : [],
      };

      const res = await issuesApi.create(payload);
      setPersistedReport(res);
      setCurrentStep(4);
    } catch (err: any) {
      setSubmissionError(`Submission failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Breadcrumb & Header */}
      <div className="border-b border-bordercol pb-5">
        <div className="flex items-center space-x-2 text-xs font-semibold text-teal mb-1.5">
          <Link to="/" className="hover:underline">NAMMA VOICE</Link>
          <span>/</span>
          <span>{t('navDetect')}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-tight">
          {t('detectTitle')}
        </h1>
        <p className="text-xs sm:text-sm text-muted mt-1 max-w-3xl leading-relaxed">
          {t('detectSubhead')}
        </p>
      </div>

      {/* 4-Step Progress Indicator */}
      <div className="grid grid-cols-4 gap-2">
        <div className={`p-2.5 rounded-xl border text-center transition-all ${
          currentStep === 1 ? 'bg-forest text-white border-forest shadow-xs' : 'bg-white border-bordercol text-navy'
        }`}>
          <span className="text-[10px] sm:text-xs font-bold block">{t('stepUpload')}</span>
        </div>
        <div className={`p-2.5 rounded-xl border text-center transition-all ${
          currentStep === 2 ? 'bg-forest text-white border-forest shadow-xs' : 'bg-white border-bordercol text-navy'
        }`}>
          <span className="text-[10px] sm:text-xs font-bold block">{t('stepReview')}</span>
        </div>
        <div className={`p-2.5 rounded-xl border text-center transition-all ${
          currentStep === 3 ? 'bg-forest text-white border-forest shadow-xs' : 'bg-white border-bordercol text-navy'
        }`}>
          <span className="text-[10px] sm:text-xs font-bold block">{t('stepLocation')}</span>
        </div>
        <div className={`p-2.5 rounded-xl border text-center transition-all ${
          currentStep === 4 ? 'bg-forest text-white border-forest shadow-xs' : 'bg-white border-bordercol text-navy'
        }`}>
          <span className="text-[10px] sm:text-xs font-bold block">{t('stepSubmit')}</span>
        </div>
      </div>

      {submissionError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-600" />
          <span>{submissionError}</span>
        </div>
      )}

      {/* STEP 1: Upload or Capture Image */}
      {currentStep === 1 && (
        <div className="bg-white rounded-2xl border border-bordercol p-6 sm:p-10 shadow-sm space-y-6">
          {/* Live Camera View if Active */}
          {isCameraActive ? (
            <div className="space-y-4 max-w-xl mx-auto text-center">
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border-2 border-forest shadow-lg">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                <div className="absolute inset-0 border-2 border-dashed border-white/50 m-6 rounded-xl pointer-events-none flex items-center justify-center">
                  <span className="text-white/80 text-xs font-medium bg-black/40 px-3 py-1 rounded-full backdrop-blur-xs">
                    Align road damage within the frame
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-center space-x-4">
                <button
                  type="button"
                  onClick={capturePhotoFromCamera}
                  className="px-6 py-3 rounded-xl bg-forest hover:bg-forest-light text-white text-xs font-bold shadow-md flex items-center space-x-2"
                >
                  <Camera className="w-4 h-4" />
                  <span>Snap Road Photo</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-3 rounded-xl border border-bordercol bg-white text-navy text-xs font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Option A: Device Camera */}
              <div className="border-2 border-dashed border-forest/30 hover:border-forest rounded-2xl p-8 text-center flex flex-col items-center justify-center space-y-4 bg-sage/20 transition-all">
                <div className="w-16 h-16 rounded-2xl bg-forest text-white flex items-center justify-center shadow-md">
                  <Camera className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-navy">{t('useCamera')}</h3>
                  <p className="text-xs text-muted mt-1 max-w-xs">
                    Capture road potholes, broken asphalt or waterlogging directly on your mobile device.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-5 py-2.5 rounded-xl bg-forest hover:bg-forest-light text-white text-xs font-bold shadow-xs flex items-center space-x-2"
                >
                  <Camera className="w-4 h-4" />
                  <span>Open Live Camera</span>
                </button>
              </div>

              {/* Option B: File Upload */}
              <div className="border-2 border-dashed border-bordercol hover:border-teal rounded-2xl p-8 text-center flex flex-col items-center justify-center space-y-4 bg-slate-50/50 transition-all relative">
                <div className="w-16 h-16 rounded-2xl bg-teal text-white flex items-center justify-center shadow-md">
                  <UploadCloud className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-navy">{t('uploadPhoto')}</h3>
                  <p className="text-xs text-muted mt-1 max-w-xs">
                    {t('dragDropText')}
                  </p>
                </div>
                <label className="px-5 py-2.5 rounded-xl bg-navy hover:bg-navy-light text-white text-xs font-bold shadow-xs cursor-pointer inline-flex items-center space-x-2">
                  <UploadCloud className="w-4 h-4" />
                  <span>Select Image File</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          )}

          <div className="flex items-center space-x-2 text-[11px] text-muted justify-center border-t border-bordercol pt-4">
            <ShieldAlert className="w-3.5 h-3.5 text-forest" />
            <span>Files are verified via Pillow format validation and capped at 5MB to ensure safe processing.</span>
          </div>
        </div>
      )}

      {/* STEP 2: Review Detection & Confirm Category */}
      {currentStep === 2 && (
        <div className="bg-white rounded-2xl border border-bordercol p-6 sm:p-8 shadow-sm space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Uploaded Image Preview */}
            <div className="lg:col-span-5 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-muted block">
                Road Photo Preview
              </span>
              <div className="rounded-xl overflow-hidden border border-bordercol shadow-inner aspect-video bg-black/5 relative">
                {imagePreviewUrl ? (
                  <img src={imagePreviewUrl} alt="Road damage preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-muted">No image</div>
                )}
                {isAnalyzing && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center text-white space-y-2 p-4 text-center">
                    <RefreshCw className="w-8 h-8 animate-spin text-teal" />
                    <span className="text-xs font-semibold">{t('modelAnalyzing')}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  setImagePreviewUrl(null);
                  setCurrentStep(1);
                }}
                className="text-xs text-muted hover:text-red-600 font-semibold inline-flex items-center space-x-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Upload a different image</span>
              </button>
            </div>

            {/* Right: Model Status & User Confirmation Form */}
            <div className="lg:col-span-7 space-y-5">
              {/* Detection Model State Banner */}
              {isAnalyzing ? (
                <div className="p-4 rounded-xl bg-teal/10 border border-teal/20 text-xs text-teal flex items-center space-x-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-teal" />
                  <span>Evaluating image features against road damage categories...</span>
                </div>
              ) : detectionResult?.model_available && detectionResult.prediction ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                  <div className="flex items-center space-x-1.5 font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Real Model Detection Result</span>
                  </div>
                  <p>
                    Predicted: <span className="font-bold">{detectionResult.prediction}</span> with{' '}
                    <span className="font-bold">{Math.round((detectionResult.confidence || 0) * 100)}%</span> confidence.
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                  <div className="flex items-center space-x-1.5 font-bold">
                    <Info className="w-4 h-4 text-amber-600" />
                    <span>{t('modelNotConfigured')}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    {t('modelNotConfiguredNotice')}
                  </p>
                </div>
              )}

              {/* Damage Category Selection (Citizen Confirmation) */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-navy">
                  {t('confirmDamageType')} *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { id: 'POTHOLE', label: t('damagePOTHOLE'), desc: 'Crater or sunken pit' },
                    { id: 'CRACKED_ROAD', label: t('damageCRACKED_ROAD'), desc: 'Longitudinal or fatigue cracks' },
                    { id: 'BROKEN_SURFACE', label: t('damageBROKEN_SURFACE'), desc: 'Disintegrated asphalt edge' },
                    { id: 'WATERLOGGING', label: t('damageWATERLOGGING'), desc: 'Deep standing stormwater' },
                    { id: 'OTHER_ROAD_DAMAGE', label: t('damageOTHER_ROAD_DAMAGE'), desc: 'Curb collapse / open trench' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setConfirmedDamageType(cat.id as DamageType)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        confirmedDamageType === cat.id
                          ? 'border-forest bg-forest/5 ring-2 ring-forest/30 shadow-2xs'
                          : 'border-bordercol bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-navy">{cat.label}</span>
                        {confirmedDamageType === cat.id && (
                          <Check className="w-4 h-4 text-forest" />
                        )}
                      </div>
                      <span className="text-[10px] text-muted block mt-0.5">{cat.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Severity Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-navy">
                  {t('selectSeverity')} *
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'LOW', label: t('severityLOW'), color: 'text-slate-700 bg-slate-100' },
                    { id: 'MEDIUM', label: t('severityMEDIUM'), color: 'text-amber-800 bg-amber-100' },
                    { id: 'HIGH', label: t('severityHIGH'), color: 'text-orange-800 bg-orange-100' },
                    { id: 'URGENT', label: t('severityURGENT'), color: 'text-red-800 bg-red-100' },
                  ].map((sev) => (
                    <button
                      key={sev.id}
                      type="button"
                      onClick={() => setConfirmedSeverity(sev.id as IssuePriority)}
                      className={`p-2 rounded-lg border text-center transition-all ${
                        confirmedSeverity === sev.id
                          ? 'border-forest ring-2 ring-forest/30 font-bold'
                          : 'border-bordercol bg-white opacity-80'
                      }`}
                    >
                      <span className="text-[11px] block">{sev.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Title & Notes */}
              <div className="space-y-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Report Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Description & Observations
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal"
                  />
                </div>
              </div>

              {/* Advance to Location Step */}
              <div className="flex justify-end pt-4 border-t border-bordercol">
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="px-6 py-2.5 rounded-xl bg-forest hover:bg-forest-light text-white text-xs font-bold shadow-xs flex items-center space-x-2"
                >
                  <span>Continue to Location Selection</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Geographic Location Selection */}
      {currentStep === 3 && (
        <div className="space-y-6">
          <ReportLocationPicker
            initialLat={locationData.latitude}
            initialLng={locationData.longitude}
            initialLandmark={locationData.landmark}
            initialLocationType={locationData.locationType}
            onLocationConfirmed={(loc) => {
              setLocationData(loc);
              setIsLocationConfirmed(true);
            }}
          />

          <div className="bg-white rounded-2xl border border-bordercol p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="anonCheckbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-forest focus:ring-forest cursor-pointer"
              />
              <label htmlFor="anonCheckbox" className="text-xs text-navy cursor-pointer font-medium">
                Submit anonymously (protect my identity from public display)
              </label>
            </div>

            <div className="flex items-center space-x-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="px-4 py-2.5 rounded-xl border border-bordercol bg-white text-navy text-xs font-bold hover:bg-slate-50"
              >
                Back
              </button>

              <button
                type="button"
                onClick={handleSubmitReport}
                disabled={isSubmitting || !isLocationConfirmed}
                className="flex-1 sm:flex-initial px-7 py-2.5 rounded-xl bg-forest hover:bg-forest-light text-white text-xs font-extrabold shadow-sm flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Submitting to Database...</span>
                  </>
                ) : (
                  <>
                    <FileCheck className="w-4 h-4" />
                    <span>Submit & Save Report</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: Confirmed & Persisted in Database */}
      {currentStep === 4 && persistedReport && (
        <div className="bg-white rounded-2xl border border-emerald-200 p-8 shadow-md text-center max-w-xl mx-auto space-y-6 animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center shadow-inner">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <span className="text-xs font-mono font-bold text-forest bg-sage/60 px-3 py-1 rounded-full uppercase">
              Reference: {persistedReport.reference_id || `#${persistedReport.id}`}
            </span>
            <h2 className="text-2xl font-extrabold text-navy tracking-tight mt-3">
              Road Damage Report Successfully Submitted!
            </h2>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              Your report has been saved to the database, validated, and placed on the digital road damage map.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-warm/80 border border-bordercol text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-muted">Confirmed Category:</span>
              <span className="font-bold text-navy">{persistedReport.damage_type || confirmedDamageType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Severity:</span>
              <span className="font-bold text-navy">{persistedReport.severity || confirmedSeverity}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Location Classification:</span>
              <span className="font-bold text-navy">{persistedReport.location_type || 'GPS'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Current Status:</span>
              <span className="font-bold text-forest">{persistedReport.status}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to={`/issues/${persistedReport.id}`}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-forest hover:bg-forest-light text-white text-xs font-bold shadow-xs flex items-center justify-center space-x-1.5"
            >
              <span>View Report Tracking &rarr;</span>
            </Link>

            <Link
              to="/nearby"
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-bordercol bg-white text-navy text-xs font-bold hover:bg-slate-50 flex items-center justify-center"
            >
              <span>View on Digital Map</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

