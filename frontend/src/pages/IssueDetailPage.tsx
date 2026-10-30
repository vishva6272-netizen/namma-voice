import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Clock,
  Heart,
  MessageSquare,
  ShieldAlert,
  ArrowLeft,
  Star,
  CheckCircle2,
  Users,
  Send,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Wrench,
  Truck,
  Activity,
  Compass,
  FileCheck,
  AlertTriangle
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { issuesApi, getAssetUrl } from '../services/api';
import { Issue, IssueComment, MatchRecommendation } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { PriorityBadge } from '../components/PriorityBadge';

export const IssueDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const issueId = Number(id);
  const { user, isAuthenticated } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();

  const [issue, setIssue] = useState<Issue | null>(null);
  const [comments, setComments] = useState<IssueComment[]>([]);
  const [recommendations, setRecommendations] = useState<MatchRecommendation[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Feedback State
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  // Flag State
  const [flagReason, setFlagReason] = useState('');
  const [showFlagModal, setShowFlagModal] = useState(false);
  const [flagSubmitted, setFlagSubmitted] = useState(false);

  // Status Change State (for Moderator/Admin/Partner)
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [newStatus, setNewStatus] = useState<string>('');
  const [statusComment, setStatusComment] = useState('');

  // Authority Road Damage Management Modals
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyStatus, setVerifyStatus] = useState<'VERIFIED' | 'REJECTED'>('VERIFIED');
  const [verifyNotes, setVerifyNotes] = useState('');

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignDept, setAssignDept] = useState('');
  const [assignTeam, setAssignTeam] = useState('');
  const [assignNotes, setAssignNotes] = useState('');

  const [showProgressModal, setShowProgressModal] = useState(false);
  const [progressPct, setProgressPct] = useState(25);
  const [progressNotes, setProgressNotes] = useState('');

  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolveNotes, setResolveNotes] = useState('');
  const [resolveAfterUrl, setResolveAfterUrl] = useState('');

  const loadIssueData = async () => {
    setIsLoading(true);
    try {
      const [issueData, commentsData] = await Promise.all([
        issuesApi.get(issueId),
        issuesApi.getComments(issueId),
      ]);
      setIssue(issueData);
      setComments(commentsData);
      setIsFollowing(!!issueData.is_followed_by_current_user);
      setFollowersCount(issueData.followers_count || 0);

      // If user is Moderator, Partner, or Admin, load recommendations
      if (user && ['MODERATOR', 'PARTNER', 'ADMIN'].includes(user.role)) {
        try {
          const recs = await issuesApi.getRecommendations(issueId);
          setRecommendations(recs);
        } catch {
          // Non-critical
        }
      }
    } catch (err: any) {
      setError(err.message || 'Issue not found.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (issueId) {
      loadIssueData();
    }
  }, [issueId, user]);

  const handleToggleFollow = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const res = await issuesApi.toggleFollow(issueId);
      setIsFollowing(res.followed);
      setFollowersCount((prev) => (res.followed ? prev + 1 : Math.max(0, prev - 1)));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!newComment.trim()) return;

    try {
      const added = await issuesApi.addComment(issueId, newComment.trim());
      setComments((prev) => [...prev, added]);
      setNewComment('');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await issuesApi.submitFeedback(issueId, {
        rating: feedbackRating,
        comments: feedbackText.trim() || undefined,
      });
      setFeedbackSubmitted(true);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleFlagContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flagReason.trim()) return;
    try {
      await issuesApi.flag(issueId, flagReason.trim());
      setFlagSubmitted(true);
      setShowFlagModal(false);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStatus) return;
    try {
      await issuesApi.updateStatus(issueId, {
        new_status: newStatus,
        comment: statusComment || undefined,
      });
      setShowStatusModal(false);
      await loadIssueData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await issuesApi.verify(issueId, {
        verification_status: verifyStatus,
        notes: verifyNotes.trim() || undefined,
      });
      setShowVerifyModal(false);
      await loadIssueData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignDept.trim()) return;
    try {
      await issuesApi.assign(issueId, {
        assigned_department: assignDept.trim(),
        assigned_team: assignTeam.trim() || undefined,
        notes: assignNotes.trim() || undefined,
      });
      setShowAssignModal(false);
      await loadIssueData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await issuesApi.updateProgress(issueId, {
        repair_progress: Number(progressPct),
        notes: progressNotes.trim() || undefined,
      });
      setShowProgressModal(false);
      await loadIssueData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolveNotes.trim()) return;
    try {
      await issuesApi.resolve(issueId, {
        resolution_notes: resolveNotes.trim(),
        after_image_url: resolveAfterUrl.trim() || undefined,
      });
      setShowResolveModal(false);
      await loadIssueData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const getDamageTypeInfo = (type?: string) => {
    switch (type) {
      case 'POTHOLE':
        return { label: t('damagePOTHOLE') || 'Pothole', symbol: '⬤', color: 'bg-rose-50 text-rose-700 border-rose-200' };
      case 'CRACKED_ROAD':
        return { label: t('damageCRACKED_ROAD') || 'Cracked Road', symbol: '⚡', color: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'BROKEN_SURFACE':
        return { label: t('damageBROKEN_SURFACE') || 'Broken Road Surface', symbol: '■', color: 'bg-purple-50 text-purple-700 border-purple-200' };
      case 'WATERLOGGING':
        return { label: t('damageWATERLOGGING') || 'Waterlogging', symbol: '💧', color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'OTHER_ROAD_DAMAGE':
        return { label: t('damageOTHER_ROAD_DAMAGE') || 'Other Road Damage', symbol: '▲', color: 'bg-orange-50 text-orange-700 border-orange-200' };
      default:
        return null;
    }
  };

  const getLocationPrecisionInfo = (prec?: string) => {
    switch (prec) {
      case 'GPS':
        return { label: 'Verified Device GPS', badge: 'bg-emerald-100 text-emerald-800' };
      case 'MANUAL_MAP':
        return { label: 'Pinpointed on Digital Map', badge: 'bg-blue-100 text-blue-800' };
      case 'APPROXIMATE_LANDMARK':
        return { label: 'Approximate Landmark', badge: 'bg-amber-100 text-amber-800' };
      case 'UNAVAILABLE':
        return { label: 'Coordinates Unavailable', badge: 'bg-slate-100 text-slate-700' };
      default:
        return { label: prec || 'Location Recorded', badge: 'bg-slate-100 text-slate-700' };
    }
  };

  if (isLoading) {
    return (
      <div className="py-24 text-center text-xs text-muted font-medium">
        Loading issue report and action details...
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center space-y-4">
        <h2 className="text-xl font-bold text-navy">Issue Not Found</h2>
        <p className="text-xs text-muted">{error || 'The requested issue could not be loaded.'}</p>
        <Link to="/issues" className="inline-block text-xs font-semibold text-teal hover:underline">
          {t('backToIssues')}
        </Link>
      </div>
    );
  }

  const isReporter = user && user.id === issue.citizen_id;
  const canModerate = user && ['MODERATOR', 'ADMIN', 'PARTNER'].includes(user.role);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Breadcrumb & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-bordercol pb-4">
        <div className="flex items-center space-x-3">
          <Link
            to="/issues"
            className="inline-flex items-center text-xs font-semibold text-muted hover:text-navy transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            <span>{t('backToIssues')}</span>
          </Link>
          <span className="font-mono text-xs font-bold text-forest bg-forest/10 px-2.5 py-1 rounded-lg border border-forest/20">
            {issue.reference_id || `NV-RD-2026-${String(issue.id).padStart(4, '0')}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleToggleFollow}
            className={`inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              isFollowing
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-white border-bordercol text-navy hover:bg-slate-50'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFollowing ? 'fill-current text-rose-600' : ''}`} />
            <span>{isFollowing ? t('followingIssue') : t('followIssue')}</span>
            <span className="ml-1 opacity-75">({followersCount})</span>
          </button>

          <button
            onClick={() => setShowFlagModal(true)}
            className="text-xs text-muted hover:text-rose-600 p-2 rounded-lg border border-bordercol hover:bg-slate-50 transition-colors"
            title="Flag inappropriate content"
          >
            <ShieldAlert className="w-4 h-4" />
          </button>

          {/* Authority Road Damage Management Actions */}
          {user && ['MODERATOR', 'ADMIN'].includes(user.role) && (
            <div className="flex flex-wrap items-center gap-1.5 pl-2 border-l border-bordercol">
              <button
                onClick={() => {
                  setVerifyStatus(issue.verification_status === 'VERIFIED' ? 'VERIFIED' : 'VERIFIED');
                  setShowVerifyModal(true);
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors flex items-center space-x-1"
                title="Verify genuine road defect"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verify</span>
              </button>

              <button
                onClick={() => {
                  setAssignDept(issue.assigned_department || 'Greater Chennai Corporation (GCC)');
                  setAssignTeam(issue.assigned_team || '');
                  setShowAssignModal(true);
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors flex items-center space-x-1"
                title="Assign field crew or contractor"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Assign</span>
              </button>

              <button
                onClick={() => {
                  setProgressPct(issue.repair_progress ?? 25);
                  setShowProgressModal(true);
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 transition-colors flex items-center space-x-1"
                title="Update repair percentage"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Progress</span>
              </button>

              <button
                onClick={() => {
                  setResolveNotes(issue.resolution_notes || '');
                  setShowResolveModal(true);
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-forest text-white hover:bg-forest-light transition-colors flex items-center space-x-1"
                title="Record resolution notes and completion"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Resolve</span>
              </button>
            </div>
          )}

          {canModerate && (
            <button
              onClick={() => {
                setNewStatus(issue.status);
                setShowStatusModal(true);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-navy text-white hover:bg-navy-light transition-colors"
            >
              Status
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Details (Left) & Sidebar (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Main Info Box */}
          <div className="bg-white rounded-2xl border border-bordercol p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                <StatusBadge status={issue.status} size="md" />
                <PriorityBadge priority={issue.priority} />
              </div>

              <div className="text-xs text-muted flex items-center space-x-2 font-medium">
                <Clock className="w-3.5 h-3.5 text-muted" />
                <span>{new Date(issue.created_at).toLocaleString()}</span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-tight leading-snug">
              {issue.title}
            </h1>

            {/* Road Damage Classification Banner */}
            {issue.damage_type && (
              <div className="p-3.5 rounded-xl border border-bordercol bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-navy">Damage Type:</span>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-bold border ${
                      getDamageTypeInfo(issue.damage_type)?.color || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <span className="mr-1">{getDamageTypeInfo(issue.damage_type)?.symbol}</span>
                    <span>{getDamageTypeInfo(issue.damage_type)?.label}</span>
                  </span>
                </div>
                <div className="flex items-center space-x-3 text-muted">
                  {issue.ai_detected_category && (
                    <span className="text-[11px] bg-teal/10 text-teal px-2 py-0.5 rounded font-medium">
                      AI Model: {issue.ai_detected_category}{' '}
                      {issue.ai_confidence ? `(${Math.round(issue.ai_confidence * 100)}%)` : ''}
                    </span>
                  )}
                  {issue.user_confirmed_category && (
                    <span className="text-[11px] bg-forest/10 text-forest px-2 py-0.5 rounded font-medium">
                      Citizen Confirmed: {issue.user_confirmed_category}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* GIS Location Details */}
            <div className="p-3.5 rounded-xl border border-bordercol bg-slate-50/70 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2 text-navy font-semibold">
                  <MapPin className="w-4 h-4 text-teal flex-shrink-0" />
                  <span>
                    {issue.address}, {issue.locality}, {issue.city}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    getLocationPrecisionInfo(issue.location_type)?.badge
                  }`}
                >
                  {getLocationPrecisionInfo(issue.location_type)?.label}
                </span>
              </div>
              {issue.landmark && (
                <p className="text-[11px] text-muted">
                  <strong>Landmark:</strong> {issue.landmark}
                </p>
              )}
              {issue.latitude !== null &&
              issue.latitude !== undefined &&
              issue.longitude !== null &&
              issue.longitude !== undefined ? (
                <div className="flex items-center justify-between pt-1 border-t border-bordercol/60 text-[11px] text-muted">
                  <div className="flex items-center space-x-2 font-mono">
                    <Compass className="w-3.5 h-3.5 text-teal" />
                    <span>
                      {issue.latitude.toFixed(5)}, {issue.longitude.toFixed(5)}
                    </span>
                    {issue.location_accuracy && (
                      <span className="text-teal font-sans">(&plusmn;{issue.location_accuracy}m accuracy)</span>
                    )}
                  </div>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${issue.latitude}&mlon=${issue.longitude}#map=17/${issue.latitude}/${issue.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center text-teal hover:underline font-semibold"
                  >
                    <span>OpenStreetMap GIS</span>
                    <ExternalLink className="w-3 h-3 ml-1" />
                  </a>
                </div>
              ) : (
                <div className="p-2 rounded-lg bg-amber-50 text-amber-800 text-[11px] flex items-center space-x-2">
                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>
                    No geographic GPS coordinates recorded. Report is identified by landmark description.
                  </span>
                </div>
              )}
            </div>

            <div className="border-b border-bordercol/60 pb-2 text-xs text-muted">
              <span>{t('reportedBy')}: <strong className="text-navy">{issue.citizen_name}</strong></span>
            </div>

            <div className="prose max-w-none text-sm text-navy/90 leading-relaxed whitespace-pre-wrap">
              {issue.description}
            </div>

            {/* Attachments Carousel / Grid */}
            {issue.attachments && issue.attachments.length > 0 && (
              <div className="pt-4 border-t border-bordercol/60">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted mb-3">Photo Evidence</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {issue.attachments.map((att) => (
                    <div key={att.id} className="rounded-xl overflow-hidden border border-bordercol bg-slate-50 h-52">
                      <img
                        src={getAssetUrl(att.file_url)}
                        alt="Issue Attachment"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Citizen Feedback Form (When Resolved) */}
          {issue.status === 'RESOLVED' && isReporter && !feedbackSubmitted && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center space-x-2 text-emerald-800 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>This issue has been resolved. Please rate the solution.</span>
              </div>

              <form onSubmit={handleSubmitFeedback} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-emerald-900 mb-1">{t('ratingLabel')}</label>
                  <div className="flex items-center space-x-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setFeedbackRating(star)}
                        className={`p-1 text-lg ${star <= feedbackRating ? 'text-amber-500' : 'text-slate-300'}`}
                      >
                        ★
                      </button>
                    ))}
                    <span className="text-xs text-muted font-medium ml-2">{feedbackRating} / 5 Stars</span>
                  </div>
                </div>

                <div>
                  <textarea
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Provide optional feedback on the quality and durability of the resolution..."
                    rows={2}
                    className="w-full p-2.5 text-xs rounded-lg border border-emerald-300 focus:outline-none focus:ring-2 focus:ring-teal/30 bg-white"
                  />
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-light"
                >
                  Submit Citizen Feedback
                </button>
              </form>
            </div>
          )}

          {feedbackSubmitted && (
            <div className="p-4 bg-emerald-100/70 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-medium text-center">
              Thank you! Your feedback has been recorded and submitted to the community audit log.
            </div>
          )}

          {/* Public Discussion & Progress Updates */}
          <div className="bg-white rounded-2xl border border-bordercol p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-bordercol pb-4">
              <h3 className="font-bold text-navy text-base flex items-center">
                <MessageSquare className="w-4 h-4 text-teal mr-2" />
                Public Discussion & Updates ({comments.length})
              </h3>
            </div>

            {/* Comment List */}
            <div className="space-y-4">
              {comments.length === 0 ? (
                <p className="text-xs text-muted text-center py-4">No comments or field updates yet. Share your observation below.</p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className={`p-4 rounded-xl border text-xs leading-relaxed space-y-1.5 ${
                      c.is_official ? 'bg-sage/20 border-teal/40' : 'bg-slate-50 border-bordercol'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 font-bold text-navy">
                        <span>{c.user_name || 'Citizen'}</span>
                        {c.is_official && (
                          <span className="text-[10px] font-semibold bg-teal text-white px-1.5 py-0.2 rounded">
                            Official Partner Note
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-muted">
                        {new Date(c.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-navy/90">{c.content}</p>
                  </div>
                ))
              )}
            </div>

            {/* Add Comment Box */}
            <form onSubmit={handleAddComment} className="pt-2 flex items-center space-x-3">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder={isAuthenticated ? "Write a civic update or observation..." : "Sign in to add a public comment..."}
                disabled={!isAuthenticated}
                className="flex-1 px-4 py-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal disabled:bg-slate-100"
              />
              <button
                type="submit"
                disabled={!isAuthenticated || !newComment.trim()}
                className="px-4 py-2.5 rounded-xl bg-forest text-white hover:bg-forest-light text-xs font-semibold disabled:opacity-50 flex items-center space-x-1"
              >
                <span>Post</span>
                <Send className="w-3.5 h-3.5 ml-1" />
              </button>
            </form>
          </div>
        </div>

        {/* Right Sidebar (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Road Damage Field Review & Repair Status Card */}
          <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted">Field Review & Repair</h4>
              <ShieldCheck className="w-4 h-4 text-forest" />
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-bordercol/60">
                <span className="text-muted">Verification:</span>
                <span
                  className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                    issue.verification_status === 'VERIFIED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : issue.verification_status === 'REJECTED'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {issue.verification_status || 'PENDING'}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-bordercol/60">
                <span className="text-muted">Assigned Department:</span>
                <span className="font-semibold text-navy">{issue.assigned_department || 'Unassigned'}</span>
              </div>
              {issue.assigned_team && (
                <div className="flex items-center justify-between pb-2 border-b border-bordercol/60">
                  <span className="text-muted">Field Crew:</span>
                  <span className="font-semibold text-navy">{issue.assigned_team}</span>
                </div>
              )}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-muted">Repair Progress:</span>
                  <span className="font-bold text-forest">{issue.repair_progress ?? 0}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-bordercol/40">
                  <div
                    className="bg-forest h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, issue.repair_progress ?? 0))}%` }}
                  />
                </div>
              </div>
              {issue.resolution_notes && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 space-y-1 mt-2">
                  <p className="font-bold">Official Resolution Record:</p>
                  <p>{issue.resolution_notes}</p>
                  {issue.resolved_at && (
                    <p className="text-[10px] text-emerald-700">
                      Resolved: {new Date(issue.resolved_at).toLocaleString()}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Collaboration Status Card */}
          <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted">Civic Coordination</h4>
            
            {issue.has_collaboration ? (
              <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-3">
                <div className="flex items-center space-x-2 text-emerald-800 font-bold text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Active Initiative in Progress</span>
                </div>
                <p className="text-[11px] text-emerald-900 leading-relaxed">
                  A partner collaboration team has formed and is coordinating tasks and resources for this issue.
                </p>
                <Link
                  to={`/partner/collaborations/${issue.collaboration_id}`}
                  className="inline-flex items-center text-xs font-bold text-forest hover:text-forest-light"
                >
                  <span>Open Collaboration Workspace</span>
                  <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </Link>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 border border-bordercol text-xs text-muted space-y-2">
                <p className="font-semibold text-navy">No active workspace yet.</p>
                <p className="text-[11px] leading-relaxed">
                  Verified partners can initiate a response team once reviewed.
                </p>
                {user?.role === 'PARTNER' && (
                  <Link
                    to="/partner/collaborations"
                    className="inline-block mt-1 text-xs font-bold text-teal hover:underline"
                  >
                    + Form Action Initiative
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Progress Timeline */}
          <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted">Lifecycle Timeline</h4>

            <div className="space-y-4 relative pl-4 before:content-[''] before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-bordercol">
              {issue.status_history?.map((hist, idx) => (
                <div key={hist.id} className="relative text-xs space-y-1">
                  <div className="absolute -left-[19px] top-1 w-2.5 h-2.5 rounded-full bg-forest border-2 border-white ring-2 ring-forest/30" />
                  <p className="font-bold text-navy">{hist.new_status}</p>
                  <p className="text-[11px] text-muted leading-snug">{hist.comment || 'Status transition recorded.'}</p>
                  <p className="text-[10px] text-muted/70">{new Date(hist.created_at).toLocaleString()}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Smart Partner Match Recommendations (Explainable AI Engine) */}
          {canModerate && recommendations.length > 0 && (
            <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-teal">Smart Partner Matches</h4>
                <span className="text-[10px] bg-teal/10 text-teal px-2 py-0.5 rounded font-semibold">Explainable Engine</span>
              </div>
              <p className="text-[11px] text-muted">
                Weighted algorithmic recommendations based on geographic proximity, domain expertise, and resource capacity:
              </p>

              <div className="space-y-3">
                {recommendations.slice(0, 3).map((rec) => (
                  <div key={rec.organisation_id} className="p-3 rounded-xl border border-bordercol hover:border-teal bg-slate-50/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <h5 className="font-bold text-navy text-xs">{rec.organisation_name}</h5>
                      <span className="px-2 py-0.5 rounded-full bg-forest text-white font-extrabold text-[10px]">
                        {rec.match_score}% Match
                      </span>
                    </div>
                    <p className="text-[11px] text-muted leading-relaxed">
                      {rec.explanation}
                    </p>
                    <div className="pt-1 flex items-center justify-between text-[10px] text-navy font-medium">
                      <span>Area: {rec.areas_served.split(',')[0]}</span>
                      {user?.role === 'ADMIN' && (
                        <Link
                          to="/partner/invitations"
                          className="text-teal hover:underline font-semibold"
                        >
                          Invite Partner &rarr;
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Flag Modal */}
      {showFlagModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-navy text-base">Report Inappropriate Content</h3>
            <p className="text-xs text-muted">
              Help keep NAMMA VOICE clean and responsible. Describe why this issue report violates community guidelines.
            </p>
            <form onSubmit={handleFlagContent} className="space-y-3">
              <textarea
                value={flagReason}
                onChange={(e) => setFlagReason(e.target.value)}
                placeholder="Reason (e.g. offensive language, duplicate fraud, spam, private address exposed)..."
                rows={3}
                required
                className="w-full p-3 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
              />
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFlagModal(false)}
                  className="px-4 py-2 rounded-lg border border-bordercol text-xs font-semibold text-muted hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                >
                  Submit Flag
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status Modal for Authorized Roles */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-navy text-base">Transition Issue Lifecycle Status</h3>
            <form onSubmit={handleStatusChange} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-navy mb-1">New Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 bg-white"
                >
                  <option value="SUBMITTED">SUBMITTED</option>
                  <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                  <option value="VERIFIED">VERIFIED</option>
                  <option value="PARTNER_MATCHING">PARTNER_MATCHING</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="ON_HOLD">ON_HOLD</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="REJECTED">REJECTED</option>
                  <option value="DUPLICATE">DUPLICATE</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Status Explanation / Audit Note</label>
                <textarea
                  value={statusComment}
                  onChange={(e) => setStatusComment(e.target.value)}
                  placeholder="Explain why the status is being updated..."
                  rows={3}
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowStatusModal(false)}
                  className="px-4 py-2 rounded-lg border border-bordercol text-xs font-semibold text-muted hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-light"
                >
                  Save Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Authority Verify Modal */}
      {showVerifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-navy text-base flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-forest" />
              <span>Field Verification Review</span>
            </h3>
            <p className="text-xs text-muted">
              Verify this road damage report following municipal physical inspection or geotagged evidence verification.
            </p>
            <form onSubmit={handleVerify} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Decision</label>
                <select
                  value={verifyStatus}
                  onChange={(e) => setVerifyStatus(e.target.value as 'VERIFIED' | 'REJECTED')}
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 bg-white"
                >
                  <option value="VERIFIED">VERIFIED — Genuine Road Damage</option>
                  <option value="REJECTED">REJECTED — False Report / Duplicate / Non-Issue</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Inspector Notes</label>
                <textarea
                  value={verifyNotes}
                  onChange={(e) => setVerifyNotes(e.target.value)}
                  placeholder="Notes from field survey or visual validation..."
                  rows={3}
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowVerifyModal(false)}
                  className="px-4 py-2 rounded-lg border border-bordercol text-xs font-semibold text-muted hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-light"
                >
                  Record Verification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Authority Assign Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-navy text-base flex items-center space-x-2">
              <Truck className="w-5 h-5 text-blue-600" />
              <span>Assign Repair Crew / Contractor</span>
            </h3>
            <form onSubmit={handleAssign} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Responsible Department</label>
                <input
                  type="text"
                  required
                  value={assignDept}
                  onChange={(e) => setAssignDept(e.target.value)}
                  placeholder="e.g. GCC Road Works & Infrastructure"
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Field Team / Contractor</label>
                <input
                  type="text"
                  value={assignTeam}
                  onChange={(e) => setAssignTeam(e.target.value)}
                  placeholder="e.g. Zone 13 Quick-Patch Rapid Crew"
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Dispatch Instructions</label>
                <textarea
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="Priority directives, material requirement, traffic safety protocols..."
                  rows={3}
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 rounded-lg border border-bordercol text-xs font-semibold text-muted hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                >
                  Assign Repair
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Authority Progress Modal */}
      {showProgressModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-navy text-base flex items-center space-x-2">
              <Activity className="w-5 h-5 text-amber-600" />
              <span>Update Repair Progress</span>
            </h3>
            <form onSubmit={handleProgress} className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-navy">Repair Completed</label>
                  <span className="font-bold text-forest text-xs">{progressPct}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={progressPct}
                  onChange={(e) => setProgressPct(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Progress Notes</label>
                <textarea
                  value={progressNotes}
                  onChange={(e) => setProgressNotes(e.target.value)}
                  placeholder="e.g. Cold asphalt laid, roller compaction completed..."
                  rows={3}
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProgressModal(false)}
                  className="px-4 py-2 rounded-lg border border-bordercol text-xs font-semibold text-muted hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
                >
                  Save Progress
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Authority Resolution Modal */}
      {showResolveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-navy text-base flex items-center space-x-2">
              <CheckCircle2 className="w-5 h-5 text-forest" />
              <span>Record Official Road Repair Resolution</span>
            </h3>
            <form onSubmit={handleResolve} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Resolution Summary & Audit Notes</label>
                <textarea
                  required
                  value={resolveNotes}
                  onChange={(e) => setResolveNotes(e.target.value)}
                  placeholder="Detail the technical repair completed, materials used, inspection results, and date..."
                  rows={4}
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Completion Photo URL (Optional)</label>
                <input
                  type="text"
                  value={resolveAfterUrl}
                  onChange={(e) => setResolveAfterUrl(e.target.value)}
                  placeholder="https://... or uploaded photo path"
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResolveModal(false)}
                  className="px-4 py-2 rounded-lg border border-bordercol text-xs font-semibold text-muted hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-light"
                >
                  Record Official Resolution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

