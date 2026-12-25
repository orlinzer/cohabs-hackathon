import type {
  AuthUserSummary,
  AvailabilitySlot,
  BuddyMatch,
  BudgetPref,
  CohabsCategory,
  CommunityClubRecord,
  CommunityHealthReport,
  CommunityHouse,
  CommunityMember,
  DietaryTag,
  GeminiMatchEngineMode,
  GeminiMatchProposal,
  GroupSizePref,
  HouseTicketRecord,
  MeetupMatchScore,
  MeetupMessageRecord,
  MeetupOrigin,
  MeetupParticipantRecord,
  MeetupRecord,
  NotificationDelivery,
  PartnerRecord,
  SocialScope,
  SuggestionBudgetStatus,
} from "@/lib/community-types";

export const ACTIVE_HOUSE_STORAGE_KEY = "cohabs_active_house_id";
export const LOCAL_COMMUNITY_STORAGE_KEY = "cohabs_meetups_state_v1";

export interface DemoNotificationItem {
  id: string;
  title: string;
  body: string;
  channel: "browser_push" | "daily_digest" | "in_app";
  createdAt: string;
  delivered: boolean;
  suppressedReason: string | null;
}

export interface LocalCommunityState {
  house: CommunityHouse;
  houses: CommunityHouse[];
  members: CommunityMember[];
  meetups: MeetupRecord[];
  participants: MeetupParticipantRecord[];
  messages: MeetupMessageRecord[];
  partners?: PartnerRecord[];
  clubs?: CommunityClubRecord[];
  houseTickets?: HouseTicketRecord[];
}

export interface CommunityContextValue {
  house: CommunityHouse;
  houses: CommunityHouse[];
  members: CommunityMember[];
  meetups: MeetupRecord[];
  participants: MeetupParticipantRecord[];
  messages: MeetupMessageRecord[];
  partners: PartnerRecord[];
  clubs: CommunityClubRecord[];
  houseTickets: HouseTicketRecord[];
  demoNotifications: DemoNotificationItem[];
  lastProposals: GeminiMatchProposal[];
  lastEngineMode: GeminiMatchEngineMode | null;
  budgetStatus: SuggestionBudgetStatus;
  health: CommunityHealthReport;
  currentUser: AuthUserSummary;
  activeMember: CommunityMember;
  activeMemberId: string;
  matchedMeetups: MeetupMatchScore[];
  myMeetups: MeetupMatchScore[];
  buddyMatches: BuddyMatch[];
  isSyncing: boolean;
  isMatching: boolean;
  isResetting: boolean;
  demoMode: boolean;
  storageMode: "postgres" | "local";
  toast: string | null;
  isAccountSheetOpen: boolean;
  setAccountSheetOpen: (open: boolean) => void;
  isWeekendModalOpen: boolean;
  setWeekendModalOpen: (open: boolean) => void;
  isNotificationsOpen: boolean;
  setNotificationsOpen: (open: boolean) => void;
  sendTestNotification: () => Promise<void>;
  signOut: () => Promise<void>;
  switchHouse: (houseId: string) => Promise<void>;
  updateProfile: (updates: {
    interests?: string[];
    wantToTry?: string[];
    clubNames?: string[];
    availability?: AvailabilitySlot[];
    groupSizePref?: GroupSizePref;
    groupSizePrefs?: GroupSizePref[];
    budgetPref?: BudgetPref;
    isAwayThisWeek?: boolean;
    openToCrossHouse?: boolean;
    optedInThisWeekend?: boolean;
    weekendNote?: string;
    socialScope?: SocialScope;
    socialScopes?: SocialScope[];
    preferredTimeWindow?: string;
    dietary?: DietaryTag;
    job?: string;
    bio?: string;
    weeklySuggestionCap?: number;
    suggestionsPaused?: boolean;
    weeklyNotificationCap?: number;
    notificationDelivery?: NotificationDelivery;
    quietHoursStart?: string;
    quietHoursEnd?: string;
    notificationsSentThisWeek?: number;
  }) => Promise<void>;
  respondMeetup: (
    meetupId: string,
    action: "join" | "pass" | "leave" | "lock_in" | "tentative",
  ) => Promise<void>;
  finalizePlan: (meetupId: string, finalizedPlan: string) => Promise<void>;
  createMeetup: (input: {
    title: string;
    activityTag: string;
    cohabsCategory: CohabsCategory;
    description: string;
    timeSlot: AvailabilitySlot;
    scheduledLabel: string;
    location: string;
    houseId: string;
    minParticipants: number;
    maxParticipants: number;
    origin?: MeetupOrigin;
    inviteMemberId?: string;
    scope?: SocialScope;
    videoLink?: string;
    partnerPerkId?: string;
    estimatedCostEur?: number;
    aiWhyMatched?: string;
  }) => Promise<MeetupRecord | null>;
  postMessage: (meetupId: string, body: string) => Promise<void>;
  runMatchmaker: (options?: {
    adHocVibe?: string;
    scope?: SocialScope;
    scopes?: SocialScope[];
    preferredTimeWindow?: string;
    groupSizePref?: GroupSizePref;
    groupSizePrefs?: GroupSizePref[];
    budgetPref?: BudgetPref;
    dietary?: DietaryTag;
    wantToTry?: string[];
  }) => Promise<number>;
  joinHouse: (input: {
    inviteCode: string;
    name: string;
    room: string;
    interests?: string[];
    availability?: AvailabilitySlot[];
  }) => Promise<{ house: CommunityHouse; member: CommunityMember } | null>;
  resetDemoData: () => Promise<void>;
  showToast: (message: string) => void;
}
