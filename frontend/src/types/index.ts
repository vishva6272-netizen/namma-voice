export type UserRole = 'CITIZEN' | 'PARTNER' | 'MODERATOR' | 'ADMIN';

export type IssueStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'PARTNER_MATCHING'
  | 'IN_PROGRESS'
  | 'ON_HOLD'
  | 'RESOLVED'
  | 'REJECTED'
  | 'DUPLICATE';

export type IssuePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type DamageType =
  | 'POTHOLE'
  | 'CRACKED_ROAD'
  | 'BROKEN_SURFACE'
  | 'WATERLOGGING'
  | 'OTHER_ROAD_DAMAGE';

export type LocationPrecision =
  | 'GPS'
  | 'MANUAL_MAP'
  | 'APPROXIMATE_LANDMARK'
  | 'UNAVAILABLE';

export type OrgType =
  | 'NGO'
  | 'COLLEGE'
  | 'VOLUNTEER_GROUP'
  | 'LOCAL_BUSINESS'
  | 'COMMUNITY_GROUP'
  | 'OTHER';

export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export type CollabStatus = 'ACTIVE' | 'ON_HOLD' | 'COMPLETED';

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'COMPLETED';

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export type ResourceType =
  | 'VOLUNTEER_TIME'
  | 'EQUIPMENT'
  | 'MATERIALS'
  | 'EXPERTISE'
  | 'VENUE'
  | 'FINANCIAL_PLEDGE';

export type FulfilmentStatus = 'PLEDGED' | 'DELIVERED' | 'VERIFIED';

export type VolunteerStatus = 'OPEN' | 'CLOSED' | 'COMPLETED';

export type VolunteerAppStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' | 'COMPLETED';

export interface User {
  id: number;
  email: string;
  full_name: string;
  phone?: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  profile?: UserProfile;
}

export interface UserProfile {
  id: number;
  user_id: number;
  bio?: string;
  locality?: string;
  city?: string;
  state?: string;
  preferred_language?: string;
  avatar_url?: string;
}

export interface IssueCategory {
  id: number;
  slug: string;
  name: string;
  name_ta: string;
  description?: string;
  icon: string;
}

export interface IssueAttachment {
  id: number;
  file_url: string;
  file_name: string;
  file_type: string;
  file_size: number;
  created_at: string;
}

export interface IssueStatusHistory {
  id: number;
  previous_status?: IssueStatus;
  new_status: IssueStatus;
  changed_by_id: number;
  comment?: string;
  created_at: string;
}

export interface Issue {
  id: number;
  reference_id?: string;
  title: string;
  description: string;
  category_id: number;
  category_name?: string;
  category_name_ta?: string;
  priority: IssuePriority;
  status: IssueStatus;
  damage_type?: DamageType | string;
  severity?: IssuePriority;
  ai_detected_category?: string;
  ai_confidence?: number;
  user_confirmed_category?: string;
  address: string;
  locality: string;
  city: string;
  latitude?: number;
  longitude?: number;
  location_type?: LocationPrecision | string;
  location_accuracy?: number;
  landmark?: string;
  verification_status?: VerificationStatus | string;
  verified_at?: string;
  assigned_department?: string;
  assigned_team?: string;
  repair_progress?: number;
  resolution_notes?: string;
  resolved_at?: string;
  distance_km?: number;
  is_anonymous: boolean;
  citizen_id: number;
  citizen_name?: string;
  duplicate_of_id?: number;
  created_at: string;
  updated_at: string;
  followers_count: number;
  comments_count: number;
  primary_image_url?: string;
  attachments?: IssueAttachment[];
  status_history?: IssueStatusHistory[];
  is_followed_by_current_user?: boolean;
  has_collaboration?: boolean;
  collaboration_id?: number;
}

export interface IssueComment {
  id: number;
  user_id: number;
  user_name?: string;
  content: string;
  is_official: boolean;
  is_flagged: boolean;
  created_at: string;
}

export interface Organisation {
  id: number;
  name: string;
  org_type: OrgType;
  description: string;
  contact_email: string;
  contact_phone?: string;
  website?: string;
  logo_url?: string;
  areas_served: string;
  expertise: string;
  available_resources: string;
  volunteer_capacity: number;
  verification_status: VerificationStatus;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Collaboration {
  id: number;
  issue_id: number;
  issue_title?: string;
  lead_org_id: number;
  lead_org_name?: string;
  title: string;
  objective: string;
  status: CollabStatus;
  internal_notes?: string;
  completion_evidence?: string;
  created_at: string;
  updated_at: string;
  members_count: number;
  tasks_count: number;
  completed_tasks_count: number;
  members?: Array<{
    id: number;
    organisation_id: number;
    organisation_name: string;
    role: string;
    joined_at: string;
  }>;
  tasks?: Task[];
  contributions?: ResourceContribution[];
}

export interface Task {
  id: number;
  collaboration_id: number;
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_date?: string;
  assigned_to_user_id?: number;
  assigned_to_name?: string;
  created_at: string;
  updated_at: string;
}

export interface ResourceContribution {
  id: number;
  collaboration_id: number;
  contributor_org_id?: number;
  contributor_org_name?: string;
  contributor_user_id?: number;
  contributor_user_name?: string;
  resource_type: ResourceType;
  description: string;
  quantity_or_hours?: string;
  fulfilment_status: FulfilmentStatus;
  created_at: string;
  updated_at: string;
}

export interface CollaborationInvitation {
  id: number;
  collaboration_id?: number;
  issue_id: number;
  issue_title?: string;
  sender_id: number;
  sender_name?: string;
  recipient_org_id: number;
  recipient_org_name?: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  message?: string;
  created_at: string;
}

export interface VolunteerOpportunity {
  id: number;
  collaboration_id: number;
  org_id: number;
  org_name?: string;
  title: string;
  description: string;
  skills_required?: string;
  capacity: number;
  location: string;
  event_date?: string;
  status: VolunteerStatus;
  applied_count: number;
  accepted_count: number;
  is_user_applied?: boolean;
  created_at: string;
}

export interface VolunteerApplication {
  id: number;
  opportunity_id: number;
  opportunity_title?: string;
  user_id: number;
  user_name?: string;
  user_email?: string;
  status: VolunteerAppStatus;
  message?: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  link?: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

export interface MatchRecommendation {
  organisation_id: number;
  organisation_name: string;
  org_type: string;
  areas_served: string;
  expertise: string;
  available_resources: string;
  verification_status: string;
  match_score: number;
  factors: Record<string, number>;
  explanation: string;
}

export interface PublicStats {
  total_issues: number;
  resolved_issues: number;
  in_progress_issues: number;
  verified_organisations: number;
  active_collaborations: number;
  active_volunteers: number;
}

export interface DetectionCategory {
  id: string;
  name: string;
  name_ta: string;
  name_hi: string;
  description: string;
}

export interface DetectionResult {
  status: 'detected' | 'model_not_configured' | 'model_runtime_missing' | 'invalid_image' | 'inference_error';
  model_available: boolean;
  model_name?: string;
  prediction?: string;
  confidence?: number;
  image_metadata?: {
    width?: number;
    height?: number;
    format?: string;
    filename?: string;
    size_bytes?: number;
  };
  supported_categories: DetectionCategory[];
  message: string;
  model_setup_guide?: string;
}

export interface HotspotLocality {
  locality: string;
  total_reports: number;
  unresolved_reports: number;
  center_lat?: number;
  center_lng?: number;
}

export interface HotspotData {
  total_reports: number;
  unresolved_count: number;
  resolved_count: number;
  verified_count: number;
  pending_verification_count: number;
  localities: HotspotLocality[];
  damage_categories: Array<{ damage_type: string; count: number }>;
  severity_distribution: Array<{ severity: string; count: number }>;
  message?: string;
}


