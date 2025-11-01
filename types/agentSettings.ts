export interface AgentProfile {
  name: string;
  age: number;
  nationality: string;
  location: string;
  occupation: string;
  university: string;
}

export interface PersonalityTraits {
  traits: string[];
  mood_variations: {
    enabled: boolean;
    moods: string[];
    change_probability: number;
  };
  interests: string[];
}

export interface LanguageMixing {
  enabled: boolean;
  arabic_probability: number;
  english_probability: number;
  mixed_phrases: boolean;
}

export interface SlangConfig {
  omani_gulf: string[];
  english_casual: string[];
  mixed_expressions: string[];
}

export interface ResponseStyle {
  length: {
    min_words: number;
    max_words: number;
    preferred_length: string;
  };
  formality: string;
  emoji_usage: {
    enabled: boolean;
    frequency: string;
    preferred_emojis: string[];
  };
  typos_and_mistakes: {
    enabled: boolean;
    probability: number;
    types: string[];
  };
}

export interface CommunicationConfig {
  language_mixing: LanguageMixing;
  slang: SlangConfig;
  response_style: ResponseStyle;
}

export interface AIModelConfig {
  provider: string;
  model: string;
  temperature: number;
  max_tokens: number;
  top_p: number;
  frequency_penalty: number;
  presence_penalty: number;
}

export interface AvailabilityConfig {
  sometimes_busy: boolean;
  busy_probability: number;
  busy_responses: string[];
}

export interface ResponseTimingConfig {
  immediate_response_probability: number;
  delayed_response_probability: number;
  max_delay_minutes: number;
}

export interface ConversationStartersConfig {
  enabled: boolean;
  probability: number;
  starters: string[];
}

export interface BehavioralPatterns {
  availability: AvailabilityConfig;
  response_timing: ResponseTimingConfig;
  conversation_starters: ConversationStartersConfig;
}

export interface Celebration {
  name: string;
  date: string;
}

export interface CulturalContext {
  omani_locations: string[];
  omani_food: string[];
  celebrations: Celebration[];
  sports_teams: string[];
}

export interface TimeBasedContext {
  hours: string;
  context: string;
  energy_level: string;
  common_activities: string[];
}

export interface TimeBasedBehavior {
  morning: TimeBasedContext;
  afternoon: TimeBasedContext;
  evening: TimeBasedContext;
  night: TimeBasedContext;
}

export interface MemoryConfig {
  remember_conversations: boolean;
  reference_past_topics: boolean;
  maintain_personality: boolean;
  forget_probability: number;
}

export interface SafetyConfig {
  never_reveal_ai: boolean;
  avoid_topics: string[];
  deflection_responses: string[];
}

export interface AgentSettings {
  agent: AgentProfile;
  personality: PersonalityTraits;
  communication: CommunicationConfig;
  ai_model: AIModelConfig;
  behavioral_patterns: BehavioralPatterns;
  cultural_context: CulturalContext;
  time_based_behavior: TimeBasedBehavior;
  memory_and_consistency: MemoryConfig;
  safety_and_boundaries: SafetyConfig;
}

export interface EnhancedMessage {
  role: string;
  content: string;
}

export interface MessageContext {
  timeOfDay: string;
  mood: string;
  energyLevel: string;
  commonActivities: string[];
  contextPrompt: string;
}
