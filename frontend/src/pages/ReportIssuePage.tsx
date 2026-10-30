import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  UploadCloud,
  MapPin,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Crosshair,
  Camera,
  Sparkles,
  X
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { issuesApi, categoriesApi, uploadsApi, getAssetUrl } from '../services/api';
import { IssueCategory, DamageType, LocationPrecision, IssuePriority } from '../types';
import { ReportLocationPicker } from '../components/ReportLocationPicker';

export const ReportIssuePage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<IssueCategory[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [priority, setPriority] = useState<IssuePriority>('MEDIUM');
  const [damageType, setDamageType] = useState<DamageType | ''>('');
  const [address, setAddress] = useState('');
  const [locality, setLocality] = useState('Chennai');
  const [landmark, setLandmark] = useState('');
  const [latitude, setLatitude] = useState<number | undefined>(13.0827);
  const [longitude, setLongitude] = useState<number | undefined>(80.2707);
  const [locationType, setLocationType] = useState<LocationPrecision>('MANUAL_MAP');
  const [locationAccuracy, setLocationAccuracy] = useState<number | undefined>(undefined);
  const [locationConfirmed, setLocationConfirmed] = useState(true);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [confirmedGenuine, setConfirmedGenuine] = useState(false);

  // Uploaded Photos
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login?redirect=/my-reports/new');
      return;
    }
    categoriesApi.list().then((cats) => {
      setCategories(cats);
      if (cats.length > 0) setCategoryId(cats[0].id);
    });
  }, [isAuthenticated]);

  // Geolocation trigger
  const handleDetectLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLatitude(Number(pos.coords.latitude.toFixed(5)));
          setLongitude(Number(pos.coords.longitude.toFixed(5)));
        },
        (err) => {
          alert('Could not access device location. Please type the address manually.');
        }
      );
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const file = files[0];
      const res = await uploadsApi.uploadImage(file);
      setUploadedPhotos((prev) => [...prev, res.file_url]);
    } catch (err: any) {
      alert(`Upload error: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmedGenuine) {
      setError('Please affirm that this report represents a genuine community issue.');
      return;
    }
    if (!categoryId) {
      setError('Please select an issue category.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const newIssue = await issuesApi.create({
        title: title.trim(),
        description: description.trim(),
        category_id: Number(categoryId),
        priority,
        address: address.trim(),
        locality: locality.trim(),
        city: 'Chennai',
        latitude,
        longitude,
        damage_type: damageType || undefined,
        severity: priority,
        location_type: locationType,
        location_accuracy: locationAccuracy,
        landmark: landmark.trim() || undefined,
        is_anonymous: isAnonymous,
        attachment_urls: uploadedPhotos,
      });

      navigate(`/issues/${newIssue.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to submit report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="bg-white rounded-2xl border border-bordercol shadow-sm p-6 sm:p-10 space-y-8">
        <div className="border-b border-bordercol pb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-teal">Civic Action Form</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-tight mt-1">
            {t('navReportIssue')}
          </h1>
          <p className="text-xs text-muted mt-1 leading-relaxed">
            Report a problem in your street or neighborhood. Your report will be verified and matched with community partner teams.
          </p>
        </div>

        {/* Road Damage AI Banner */}
        <div className="bg-gradient-to-r from-forest/10 via-teal/10 to-sage/30 border border-teal/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="p-2.5 rounded-xl bg-forest text-white flex-shrink-0">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-navy flex items-center space-x-1">
                <span>{language === 'ta' ? 'சாலை சேதம் கண்டறிதல் வசதி' : 'Smart Pothole & Road Damage Detection'}</span>
                <span className="text-[10px] bg-forest text-white px-1.5 py-0.2 rounded font-semibold">AI</span>
              </h3>
              <p className="text-[11px] text-muted mt-0.5">
                {language === 'ta'
                  ? 'புகைப்படம் அல்லது நேரடி கேமரா மூலம் குழிகள், விரிசல்களை தானாக பகுப்பாய்வு செய்து விரைவாக புகாரளிக்கவும்.'
                  : 'Capture or upload road photos to run computer-vision analysis with interactive GPS verification.'}
              </p>
            </div>
          </div>
          <Link
            to="/detect"
            className="px-4 py-2 rounded-xl bg-forest hover:bg-forest-light text-white text-xs font-bold flex items-center space-x-1.5 flex-shrink-0 shadow-xs"
          >
            <span>{language === 'ta' ? 'கேமரா கண்டறிதல்' : 'Launch Detection'}</span>
            <Sparkles className="w-3.5 h-3.5" />
          </Link>
        </div>

        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Issue Title */}
          <div>
            <label className="block text-xs font-bold text-navy mb-1.5">
              Issue Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Broken Storm Drain Overflowing onto 3rd Cross Street"
              className="w-full px-4 py-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal font-medium"
            />
          </div>

          {/* Category & Priority Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-navy mb-1.5">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-bordercol bg-white focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal font-medium"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {language === 'ta' ? c.name_ta : c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy mb-1.5">
                Road Damage Type (Optional)
              </label>
              <select
                value={damageType}
                onChange={(e) => setDamageType(e.target.value as DamageType)}
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-bordercol bg-white focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal font-medium"
              >
                <option value="">-- General Civic Issue --</option>
                <option value="POTHOLE">{t('damagePOTHOLE') || 'Pothole'}</option>
                <option value="CRACKED_ROAD">{t('damageCRACKED_ROAD') || 'Cracked Road'}</option>
                <option value="BROKEN_SURFACE">{t('damageBROKEN_SURFACE') || 'Broken Surface'}</option>
                <option value="WATERLOGGING">{t('damageWATERLOGGING') || 'Waterlogging'}</option>
                <option value="OTHER_ROAD_DAMAGE">{t('damageOTHER_ROAD_DAMAGE') || 'Other Road Damage'}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy mb-1.5">
                Urgency / Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as IssuePriority)}
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-bordercol bg-white focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal font-medium"
              >
                <option value="LOW">{t('priorityLOW')}</option>
                <option value="MEDIUM">{t('priorityMEDIUM')}</option>
                <option value="HIGH">{t('priorityHIGH')}</option>
                <option value="URGENT">{t('priorityURGENT')}</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-navy mb-1.5">
              Detailed Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the severity, how long it has been present, and the safety risks to pedestrians or vehicles..."
              className="w-full p-4 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal leading-relaxed"
            />
          </div>

          {/* Location Details with ReportLocationPicker */}
          <div className="space-y-4 pt-2 border-t border-bordercol/60">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted">GIS Digital Location Picker</h3>
              <span className="text-[10px] text-teal font-semibold">OpenStreetMap Supported</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-navy mb-1.5">
                  Locality / Area <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. Velachery, Adyar, Guindy"
                  className="w-full px-4 py-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-navy mb-1.5">
                  Street Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. 100 Feet Bypass Road"
                  className="w-full px-4 py-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-navy mb-1.5">
                  Landmark Description
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Opposite Metro Pillar 42"
                  className="w-full px-4 py-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal"
                />
              </div>
            </div>

            {/* Interactive Leaflet Location Picker */}
            <ReportLocationPicker
              initialLat={latitude}
              initialLng={longitude}
              initialLandmark={landmark || address}
              initialLocationType={locationType}
              onLocationConfirmed={(loc) => {
                setLatitude(loc.latitude);
                setLongitude(loc.longitude);
                setLocationType(loc.locationType);
                setLocationAccuracy(loc.locationAccuracy);
                if (loc.landmark) setLandmark(loc.landmark);
                if (loc.addressDescription && !address) setAddress(loc.addressDescription);
                setLocationConfirmed(true);
              }}
            />
          </div>

          {/* Photo Upload */}
          <div className="space-y-3 pt-2 border-t border-bordercol/60">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Supporting Evidence (Photos)</h3>

            <div className="flex flex-wrap gap-3">
              {uploadedPhotos.map((url, i) => (
                <div key={i} className="relative w-24 h-24 rounded-xl overflow-hidden border border-bordercol bg-slate-100">
                  <img src={getAssetUrl(url)} alt="Evidence" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setUploadedPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-1 right-1 p-0.5 bg-black/60 rounded-full text-white hover:bg-black"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}

              <label className="w-24 h-24 rounded-xl border-2 border-dashed border-bordercol hover:border-teal flex flex-col items-center justify-center cursor-pointer transition-colors text-muted hover:text-teal bg-slate-50">
                <UploadCloud className="w-6 h-6 mb-1" />
                <span className="text-[10px] font-semibold">{isUploading ? 'Uploading...' : 'Add Photo'}</span>
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={handlePhotoUpload}
                  disabled={isUploading}
                  className="hidden"
                />
              </label>
            </div>
            <p className="text-[11px] text-muted">
              Upload clear photos of the defect. Allowed formats: JPG, PNG, WebP (max 5MB).
            </p>
          </div>

          {/* Privacy & Declaration */}
          <div className="space-y-3 pt-2 border-t border-bordercol/60">
            <label className="flex items-start space-x-2.5 cursor-pointer text-xs text-navy">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="mt-0.5 rounded border-bordercol text-teal focus:ring-teal"
              />
              <span>
                <strong>Display report anonymously on public map.</strong> (Your account will remain internally linked for moderation).
              </span>
            </label>

            <label className="flex items-start space-x-2.5 cursor-pointer text-xs text-navy">
              <input
                type="checkbox"
                required
                checked={confirmedGenuine}
                onChange={(e) => setConfirmedGenuine(e.target.checked)}
                className="mt-0.5 rounded border-bordercol text-forest focus:ring-forest"
              />
              <span className="text-muted leading-relaxed">
                I declare that this report represents an actual civic concern in my locality and adheres to the NAMMA VOICE community guidelines.
              </span>
            </label>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || !confirmedGenuine}
              className="w-full sm:w-auto px-8 py-3 rounded-xl bg-forest hover:bg-forest-light text-white font-bold text-xs shadow-md disabled:opacity-50 transition-all flex items-center justify-center space-x-2"
            >
              <span>{isSubmitting ? 'Submitting Report...' : 'Publish Civic Report'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

