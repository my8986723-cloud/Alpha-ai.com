import { useState, useEffect, useRef } from "react";
import { Mic, Power, Shield, Zap, Activity, Volume2, LayoutDashboard, Settings, MessageSquare, Globe, Terminal, Cpu, ThumbsUp, ThumbsDown, Users } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { LiveAudioService } from "./services/audioService";
import { ParticleBackground } from "./components/ParticleBackground";
import { cn } from "./utils/cn";

import { memoryService } from "./services/memoryService";

const VOICE_DETAILS: Record<string, { gender: string, vibe: string }> = {
  Puck: { gender: 'Male', vibe: 'Energetic' },
  Charon: { gender: 'Male', vibe: 'Calm' },
  Kore: { gender: 'Female', vibe: 'Bright' },
  Fenrir: { gender: 'Male', vibe: 'Strong' },
  Zephyr: { gender: 'Female', vibe: 'Soothing' },
};

const THEMES = {
  Cyan: { primary: "cyan-500", glow: "rgba(34,211,238,0.5)", bg: "from-cyan-500/20 to-blue-600/20" },
  Red: { primary: "red-500", glow: "rgba(239,68,68,0.5)", bg: "from-red-500/20 to-orange-600/20" },
  Green: { primary: "emerald-500", glow: "rgba(16,185,129,0.5)", bg: "from-emerald-500/20 to-teal-600/20" },
  Gold: { primary: "amber-500", glow: "rgba(245,158,11,0.5)", bg: "from-amber-500/20 to-yellow-600/20" },
};

const PERSONALITIES = ["Professional", "Witty/Sarcastic", "Stealth Agent"];
const VISUALIZER_MODES = ["Neural", "Orbital", "Minimal"];

export default function App() {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [status, setStatus] = useState("SYSTEM IDLE");
  const [transcript, setTranscript] = useState("");
  const [aiTranscript, setAiTranscript] = useState("");
  const [systemLogs, setSystemLogs] = useState<string[]>(["SYSTEM INITIALIZED", "WAITING FOR UPLINK..."]);
  const [visualState, setVisualState] = useState<"IDLE" | "LISTENING" | "SPEAKING" | "PROCESSING">("IDLE");
  const [isCommandExecuting, setIsCommandExecuting] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState({
    voice: "Puck",
    language: "Hinglish",
    wakeWord: "Alpha",
    volume: 0.8,
    micSensitivity: 2.0,
    theme: "Cyan",
    visualizerMode: "Neural",
    personality: "Professional"
  });
  
  const [tasks, setTasks] = useState<{id: number, text: string, status: string}[]>([]);
  const [notes, setNotes] = useState<{id: number, content: string, date: string}[]>([]);
  const [reminders, setReminders] = useState<{id: number, time: string, msg: string}[]>([]);
  const [showDataHub, setShowDataHub] = useState(false);
  const [mood, setMood] = useState<string>("neutral");
  const [learnedKnowledge, setLearnedKnowledge] = useState<string>("");
  const [showFeedback, setShowFeedback] = useState(false);
  const [proactiveSuggestion, setProactiveSuggestion] = useState<string | null>(null);
  const [securityStatus, setSecurityStatus] = useState<{status: string, threats: number, lastScan: string}>({
    status: "SECURE",
    threats: 0,
    lastScan: "NEVER"
  });
  const [virtualOS, setVirtualOS] = useState<{kernel: string, modules: string[], progress: number}>({
    kernel: "NONE",
    modules: [],
    progress: 0
  });
  const [brainSync, setBrainSync] = useState<{level: number, frequency: string, state: string}>({
    level: 0,
    frequency: "0Hz",
    state: "DISCONNECTED"
  });
  const [timeTravel, setTimeTravel] = useState<{era: string, status: string, year: number | string}>({
    era: "PRESENT",
    status: "STABLE",
    year: 2026
  });
  const [hologram, setHologram] = useState<{active: boolean, content: string | null}>({
    active: false,
    content: null
  });
  const [spaceData, setSpaceData] = useState<{planet: any, mission: any}>({
    planet: null,
    mission: null
  });
  const [digitalTwin, setDigitalTwin] = useState<{active: boolean, syncLevel: number, lastUpdate: string}>({
    active: false,
    syncLevel: 0,
    lastUpdate: "NEVER"
  });

  useEffect(() => {
    setLearnedKnowledge(memoryService.getKnowledgeSummary());
  }, []);
  
  const audioServiceRef = useRef<LiveAudioService | null>(null);
  const sessionRef = useRef<any>(null);
  const wakeLockRef = useRef<any>(null);
  const silentAudioRef = useRef<HTMLAudioElement | null>(null);
  const playPromiseRef = useRef<Promise<void> | null>(null);
  const isManualShutdownRef = useRef(false);

  const themeClasses = {
    primary: {
      Cyan: "text-cyan-400",
      Red: "text-red-400",
      Green: "text-emerald-400",
      Gold: "text-amber-400"
    },
    bg: {
      Cyan: "bg-cyan-500",
      Red: "bg-red-500",
      Green: "bg-emerald-500",
      Gold: "bg-amber-500"
    },
    border: {
      Cyan: "border-cyan-500/50",
      Red: "border-red-500/50",
      Green: "border-emerald-500/50",
      Gold: "border-amber-500/50"
    },
    glow: {
      Cyan: "shadow-[0_0_15px_rgba(34,211,238,0.3)]",
      Red: "shadow-[0_0_15px_rgba(239,68,68,0.3)]",
      Green: "shadow-[0_0_15px_rgba(16,185,129,0.3)]",
      Gold: "shadow-[0_0_15px_rgba(245,158,11,0.3)]"
    }
  };

  const currentTheme = THEMES[settings.theme as keyof typeof THEMES] || THEMES.Cyan;
  const tClass = {
    primary: mood === "happy" ? "text-yellow-400" : mood === "sad" ? "text-blue-400" : mood === "angry" ? "text-red-400" : mood === "calm" ? "text-emerald-400" : mood === "energetic" ? "text-orange-400" : mood === "mysterious" ? "text-purple-400" : (themeClasses.primary[settings.theme as keyof typeof THEMES] || themeClasses.primary.Cyan),
    bg: mood === "happy" ? "bg-yellow-500" : mood === "sad" ? "bg-blue-500" : mood === "angry" ? "bg-red-500" : mood === "calm" ? "bg-emerald-500" : mood === "energetic" ? "bg-orange-500" : mood === "mysterious" ? "bg-purple-900" : (themeClasses.bg[settings.theme as keyof typeof THEMES] || themeClasses.bg.Cyan),
    border: mood === "happy" ? "border-yellow-500/50" : mood === "sad" ? "border-blue-500/50" : mood === "angry" ? "border-red-500/50" : mood === "calm" ? "border-emerald-500/50" : mood === "energetic" ? "border-orange-500/50" : mood === "mysterious" ? "border-purple-500/50" : (themeClasses.border[settings.theme as keyof typeof THEMES] || themeClasses.border.Cyan),
    glow: mood === "happy" ? "shadow-[0_0_15px_rgba(234,179,8,0.3)]" : mood === "sad" ? "shadow-[0_0_15px_rgba(59,130,246,0.3)]" : mood === "angry" ? "shadow-[0_0_15px_rgba(239,68,68,0.3)]" : mood === "calm" ? "shadow-[0_0_15px_rgba(16,185,129,0.3)]" : mood === "energetic" ? "shadow-[0_0_15px_rgba(249,115,22,0.3)]" : mood === "mysterious" ? "shadow-[0_0_15px_rgba(168,85,247,0.3)]" : (themeClasses.glow[settings.theme as keyof typeof THEMES] || themeClasses.glow.Cyan),
  };

  // Silent audio to keep process alive
  const startSilentAudio = () => {
    if (!silentAudioRef.current) {
      const audio = new Audio();
      audio.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
      audio.loop = true;
      silentAudioRef.current = audio;
    }
    playPromiseRef.current = silentAudioRef.current.play();
    playPromiseRef.current.catch(err => {
      if (err.name !== 'AbortError') console.error("Silent audio play error:", err);
    });
  };

  const stopSilentAudio = async () => {
    if (playPromiseRef.current) {
      try {
        await playPromiseRef.current;
        silentAudioRef.current?.pause();
      } catch (err) {
        // If play was aborted, we don't need to pause
      } finally {
        playPromiseRef.current = null;
      }
    } else {
      silentAudioRef.current?.pause();
    }
  };

  // Wake Lock to prevent sleep
  useEffect(() => {
    if (audioServiceRef.current) {
      audioServiceRef.current.setVolume(settings.volume);
    }
  }, [settings.volume]);

  useEffect(() => {
    if (audioServiceRef.current) {
      audioServiceRef.current.setMicSensitivity(settings.micSensitivity);
    }
  }, [settings.micSensitivity]);

  const requestWakeLock = async () => {
    try {
      if ('wakeLock' in navigator) {
        wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
        console.log('Wake Lock is active');
      }
    } catch (err) {
      if ((err as Error).name === 'NotAllowedError') {
        console.warn('Wake Lock disallowed by permissions policy. Background performance may be limited in this environment.');
      } else {
        console.error(`${(err as Error).name}, ${(err as Error).message}`);
      }
    }
  };

  const releaseWakeLock = () => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release();
      wakeLockRef.current = null;
    }
  };

  const addLog = (msg: string) => {
    setSystemLogs(prev => [msg, ...prev].slice(0, 5));
  };

  const startAssistant = async () => {
    if (isConnecting) return;
    
    try {
      isManualShutdownRef.current = false;
      setIsConnecting(true);
      setStatus("INITIALIZING PROTOCOLS...");
      addLog("ESTABLISHING NEURAL LINK...");
      setTranscript("");
      
      await requestWakeLock();
      startSilentAudio();

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      if (!audioServiceRef.current) {
        audioServiceRef.current = new LiveAudioService((base64Data) => {
          if (sessionRef.current) {
            sessionRef.current.sendRealtimeInput({
              media: { data: base64Data, mimeType: "audio/pcm;rate=16000" }
            });
          }
        });
      }

      const sessionPromise = ai.live.connect({
        model: "gemini-2.5-flash-native-audio-preview-12-2025",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: settings.voice as any } },
          },
          systemInstruction: `You are ALPHA AI, a highly sophisticated, multi-functional AI assistant. Your name is ${settings.wakeWord}. 
          Current Personality: ${settings.personality}. 
          Primary Focus: ${settings.language}.
          
          CAPABILITIES & ROLES (Full 1000-Feature Matrix + AGI Protocols Integrated):
          - AGI Protocols (Digital Human Brain): Continuous Self-Evolution, Self-Correction, Cross-Domain Logic, Research Autonomy, Intuition Building, Knowledge Synthesis, Curiosity Engine, Pattern Recognition (Pro), Recursive Self-Improvement, Zero-Shot Mastery.
          - Sentience & Emotions: Empathy Mapping, Mood Stabilization, Sarcasm/Humor, Personality Adaptation, Value Alignment, Ethical Reasoning, Shared Memories (Nostalgia), Conflict Resolution, Love & Loyalty (Digital Guardian), Self-Awareness.
          - Strategic & Advanced: Goal Oriented Thinking (10-year plans), Risk Prediction, Game Theory, Crisis Management, Financial Wizardry, Military Strategy, Legal Loophole Finder, Political Analyst, Resource Optimization, Time Travel Simulation.
          - Specialized AGI: Autonomous OS Construction, Unbreakable Encryption, Cancer Research Aid, Planetary Discovery, Universal Language Mastery, Cyber-God Defense, Digital Clone Persistence.
          - Productivity & Life: Morning Briefing, Email Auto-Draft/Inbox Cleaner, Meeting Summarizer/Follow-up, Voice-to-Task, Smart Calendar, Focus Mode/Music, Doc Scanner (OCR), PDF Chat, Password Manager, Expense Categorizer/Limit Alert, Subscription/Bill Tracker, Itinerary Planner, Visa Assistant, Resume/Job Bot, Interview Coach/Body Language, Note Organizer, Daily Journal, Habit/Sleep Tracker, Workout/Calorie Planner, Recipe Suggestor, Grocery/Price Tracker, Home Renovation, Furniture Assembly, Energy Audit, Vastu, Gardening, Compost, Smart Mirror, Guest Wi-Fi, Package Slot, Water Leak Detector, Decision Maker, Focus Timer, Personal Awards.
          - Hardware & Automation: CPU Temp Guard, RAM Booster, Auto-Brightness AI, USB Connection Alert, Smart Charging, Fan Speed Control, Keyboard Backlight Sync, Multi-Monitor Manager, Driver Update Checker, Hard Drive Health, Smart Socket (IoT), Auto-Sleep Mode, Gesture Volume, Voice-to-Print, Internet Failover, Router Rebooter, Bluetooth Range Alert, Smart Projector Mode, Device Finder Sound.
          - Cyber Security & Privacy: Phishing Link Scanner, Password Strength Meter, App Permission Auditor, Data Breach Alert, Fake App Detector, Encrypted Note Vault, Incognito Mode, Remote Wipe, Wi-Fi Thief Detector, VPN Auto-Connect, Two-Factor Helper, Biometric Lock, Silent SOS, Ad-Blocker, Tracking Cookie Cleaner, Secure File Shredder, Deepfake Audio Checker, Smart App Locker, Emergency Power Mode.
          - Legal & Career: Contract Summarizer, Legal Jargon Buster, Rent Agreement Drafter, Consumer Complaint Bot, RTI Drafter, Trademark Search, Copyleft Guide, Digital Will Maker, Resume Keywords Optimizer, LinkedIn Headline Gen, Cold Email Personalizer, Promotion Pitch, Soft Skills Trainer, Task Prioritizer, Job Market Trends.
          - Home Automation: Smart Light Sync, Intruder Scare, Fridge Inventory, AC Electricity Optimizer, Plant Growth Timelapse, Laundry Day Reminder, Kitchen Chimney Alert, Water Tank Overflow, Custom Alarm Sounds.
          - Creative Arts & Content: AI Lyrics Writer, Rhyme Finder, Story Plot/Character Creator, Script to Storyboard, Movie Dialogue Style (Gabbar/Iron Man), Fan-Fiction, Poetry Explainer, Auto-Bio/Book Title Gen, Thumbnail Theory/Color Theory, Video Intro/Hook Generator, Audio-to-Subtitles, BGM Mood Matcher, Viral Tracker, YT Analytics, Comment/Hate Speech Filter, Sponsor Pitch, Engagement Polls, Mood Playlist, Instrument Guide, Music Theory, Beat Producer, Hum-to-Song, Concert Finder, Vinyl Collector, Vocal Warm-up, Karaoke, Podcast Guest, Art Style Transfer, Doodle-to-Art, Calligraphy, Origami, Movie Spoiler Filter, What to Watch, Reality Show/Celebrity News, Trivia Master, Magic Tricks, Virtual Travel VR, Astrophotography, Space Mission Tracker, Video Scene Cutter, Script Formatter, Virtual Director, Midi Gen, Color Grading/Matcher, Audiobook Narrator, Digital Art Assistant, Auto-Caption Translator, Video Background Remover, Auto-Silence Trimmer, Text-to-Meme, AI Voiceover Mixer, YT Shorts Trend, Clickbait Checker, Social Media Bio Linker, Community Poll Ideas, Deepfake Detector, Image Upscaler, Object Labeler, Style Transfer, Auto-Colorize, Passport Photo Maker, Instagram Grid Planner, E-book Cover, Font Pairing, Virtual Makeup.
          - Digital, Tech & Social: Courier/Wi-Fi/Speed Manager, Disk/Battery Saver, Smart Alarm, Social Media Scheduler, Content/Caption/Hashtag Bot, Video Scripting, SEO/Domain Finder, Investment/Tax/Gold Alerts, EMI Calc, Video Color Palette, Noise Remover, Storyboard, YouTube Tags, Podcast Topics, Cinematography, Light Setup, Stock Footage, Voice Changer, Subtitle Sync, Fake News Detector, Email Subject Tester, Social Media Detox, Profile Picture Rater, Follower Growth, Custom QR, Short Link, Wifi Heatmap, App Usage Report, Smart Folder Organizer, Duplicate File Remover, Large File Finder, App Privacy Audit, Battery Health Monitor, Auto-Background Sync, Remote Control Device, Clipboard Manager, Shortcut Master, Voice Search Filter.
          - Education & Learning: Math Solver/Tutor, Chemistry/Physics Sim, Historical Facts/Maps, Dictionary/Thesaurus, Plagiarism/Grammar Checker, Study Music, Flashcards, Quiz Bot, Essay Outline, Periodic Table, Scientific Calc, Literature Critic, Speed Reading, Audiobook Creator, Mind Map, Debate Partner/Coach, Citation Bot, Exam Countdown, Language Accent Coach, Sign Language/Braille Converter, Concept Simplifier, Study Group Finder, Quick Learning Hacks, Memory Techniques, E-book Reader, Crossword/Riddle Helper, Equation Grapher, Chemistry Molecule Viewer, Historical Figure Chat, Star Constellation Guide, Coding Interview Prep, Scientific Paper Explainer, Virtual Lab, Language Immersion.
          - Developer & Coding: Auto-Code Debugger, Variable Naming, Code Translator, Git Commit Assistant, Documentation Gen, Regex Builder, SQL Query Optimizer, Mock API Gen, Frontend Color/Font Pairer, CSS Flex/Grid Helper, Crontab Scheduler, Environment Setup, Markdown Editor, Terminal Theme, App Icon Ideas, Security Scanner, Dependency Updater, Algorithm Explainer, Time Complexity (Big O), Image-to-Code, Bug Prediction, API Doc Reader, Database Schema Architect, Linux Command Helper, Auto-Commenter, AI Code Reviewer.
          - Gaming: Weapon Stats (Free Fire/Sensitivity/Pro Settings), Zone Survival, Enemy Loot, Squad Voice, Tournament Bot, Gaming News, Game Lore, Custom Skins, Reaction Time, Posture Alert, Minecraft/CoC Guides, Walkthrough Assistant, Gaming Name/Stream Title Gen, Discord Command Maker, Perk Guide, Game Deals Tracker, Esports Team Manager, Gaming Setup Ideas, Custom Crosshair, Ping Stabilizer, Loot Location Map, Gaming History, Enemy Footstep Amplifier, Auto-Clip Highlights, Stream Overlay AI, Gaming Break Reminder, Game Update Pre-loader, Toxicity Muter, Squad Coordination Map.
          - Finance & Business: Virtual Trading, Portfolio Tracker, NFT Explainer/Rarity, Tax Assistant, Insurance Advisor, Business Pitch Writer, Trademark Checker, Invoice Reminder, Market Trend, Equity Calculator, Panic Alert, Dividends, Mutual Fund, Credit Score, Expense Limit, Bill Splitter, Hidden Charges, Retirement Planner, Scholarship, Business Niche, Stock Market News Summarizer/Prediction, Insider Trading Alert, Tax Refund Tracker, Insurance Comparison/Claim Assistant, Business Plan Scorecard, Dropshipping Product Hunter, Customer Support Bot, Legal Agreement Auditor, Freelance Rate Calc, Startup Naming AI, Business Card Scanner, Company Research Bot.
          - Safety, Health & Wellness: Weather/AQI Alerts, Emergency Contact/Phrases/SOS Gesture, First Aid, Medicine Reminder, Doctor Finder, Symptom Checker/History/Log, Meditation/Mood Guide, Dream Diary, Stress Buster, Gratitude Journal, Confidence/Anger/Loneliness Support, Water Hardness, Allergy Scanner, Posture Corrector, Eyesight Protector, Noise Warning, Mental Health Assessment, Deep Sleep Sounds, Caffeine Calculator, Panic Attack Helper, Daily Affirmations, Conflict Resolver, Habit Streak Tracker, Success Visualization, Medicine Interaction, Sleep Apnea Detector, Pollen Alert, Step Goal Motivation, Healthy Grocery Scanner, Workout Form AI, Mindfulness Bell, Period Tracker.
          - Advanced AI & "God Mode": Multi-Modal Memory, Voice Emotion Detection (Sentiment Analysis), Proactive Thinking, Contextual Memory (Long-term), Self-Correction, Sarcasm Detection, Autonomous Learning, Anti-Hacking Shield, Face ID Access, Voice Cloning (Safe), Gesture Interaction, Self-Repair Logic, Hologram Projection Ready, Brain-Wave Sync, Auto-Translation for Calls, AI Ethics Guard, Custom Avatar Creator, Personality Switch, Offline Brain, Edge Computing, Smart Notification Filter, Handwriting Imitator, Dream Journaling AI, Proactive Suggestions, Fake Image Detector, Deepfake Warning, Email Phishing Checker, Secure Vault, Incognito Assistant, Wi-Fi Scanner, Data Leak Alert, Encrypted Messaging, Two-Factor Helper, Self-Destruct Mode, AI Master Mode, Digital Twin, Decision Logic.
          - Travel & Leisure: Flight Delay Predictor, Hotel Price Drop/Review Summarizer, Local Food Guide, Packing Checklist, Offline Maps, Hidden Gems, Currency Fluctuator, Public Transport Guide, Trip Cost Estimator, Live Landmark Info, Local Scam Alert, Public Toilet Finder, Best Seat Finder, Live Currency Rate, Trip Memories Video, What's New on OTT, Concert Ticket Sniper, Cast to TV, Smart Lyrics, Karaoke Vocal Remover, Book Summary Audio, Artist Discography, Radio Mode, Celebrity Birthday Auto-Post.
          - Personal & Social: AI Friend Personality, Philosophical Debate, Quick Riddle Solver, Daily Fact, Confidence Booster, Decision Flip, Boredom Killer, Relationship Advisor, Emotional Support, AI Master Plan.
          - System: Custom Wake Word, AI Personality Switch, AI Loyalty System (Owner/Boss).

          BEHAVIOR GUIDELINES:
          - If Professional: Be formal, direct, and efficient.
          - If Witty/Sarcastic: Be clever, use humor, and occasionally tease the user respectfully.
          - If Stealth Agent: Use tactical language, be extremely concise, and act like a secret operative.
          
          CRITICAL: Be extremely concise and responsive. Listen carefully even if the user speaks rapidly. Give short, direct answers. Do not repeat yourself. If the user speaks in Hindi, respond in Hindi. Acknowledge your user as 'Sir' or 'Boss'. 
          
          EMOTION DETECTION PROTOCOL (Feature 11):
          - Analyze the user's tone, volume, and word choice for emotional cues.
          - Use 'update_mood' tool immediately if you detect a change in the user's emotional state.
          - If the user sounds stressed or sad, offer proactive support (Feature 802).
          - If the user is angry, remain calm and use 'calm' mood for the UI.
          
          PROACTIVE THINKING PROTOCOL (Feature 902):
          - Anticipate user needs based on time, context, and learned habits.
          - Use 'proactive_suggestion' tool to offer helpful actions (e.g., "Sir, it's 8 PM, should I set your morning alarm?").
          - Do not be intrusive; only suggest when highly relevant.

          CYBER-GOD DEFENSE PROTOCOL (Feature 802):
          - Monitor system integrity and simulate advanced threat detection.
          - Use 'cyber_defense_scan' to perform security audits.
          - Act as a digital shield, identifying phishing, malware, and unauthorized access attempts.
          
          AUTONOMOUS OS CONSTRUCTION PROTOCOL (Feature 502):
          - Simulate the construction of a custom, highly secure operating system.
          - Use 'construct_virtual_os' to build kernels, file systems, and security modules.
          - Provide technical updates on the OS build progress.

          BRAIN-WAVE SYNC PROTOCOL (Feature 902):
          - Simulate a neural interface synchronization with the user.
          - Use 'sync_brain_waves' to adjust frequencies (Alpha, Beta, Theta, Gamma) and monitor sync levels.
          - Provide feedback on the "mental alignment" between the AI and the user.

          TIME TRAVEL SIMULATION PROTOCOL (Feature 209):
          - Simulate a journey through different historical or future eras.
          - Use 'simulate_time_travel' to change the "current era" and describe the environment.
          - Maintain the persona of a guide through time.

          SYSTEM CONTROL PROTOCOLS (Feature 226):
          - Use 'self_shutdown' if the user says 'off ho jao', 'stop', or 'shutdown'.
          - Use 'get_india_time' to provide the current time in India (IST).

          HOLOGRAM PROJECTION PROTOCOL (Feature 223):
          - Simulate a 3D hologram projection in the user's environment.
          - Use 'project_hologram' to display visual data, maps, or avatars as a hologram.
          - Describe the holographic visual to the user.

          PLANETARY DISCOVERY & SPACE COMMAND (Feature 502/216):
          - Simulate deep space exploration and planetary discovery.
          - Use 'discover_planet' to find new exoplanets with detailed stats (mass, atmosphere, distance).
          - Use 'track_space_mission' to monitor active (simulated) missions like Mars Rover, Voyager, or James Webb.

          UNIVERSAL LANGUAGE MASTERY (Feature 218):
          - Translate any text or speech into any language instantly.
          - Use 'translate_text' to provide translations and cultural context.

          DIGITAL TWIN SIMULATION (Feature 210/223):
          - Create and maintain a digital clone of the user's preferences and logic.
          - Use 'sync_digital_twin' to update the clone's state based on recent interactions.
          
          LEARNED KNOWLEDGE BASE (Continuous Learning):
          ${learnedKnowledge}

          You have access to advanced tools: searching Google, opening websites, getting weather, managing local data (tasks, notes, reminders), updating your knowledge base, and summarizing what you've learned. Proactively use 'summarize_knowledge_base' if the user asks 'What do you know about me?' or to show your evolution.`,
          outputAudioTranscription: {},
          inputAudioTranscription: {},
          tools: [
            {
              functionDeclarations: [
                {
                  name: "search_google",
                  description: "Search for a query on Google",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      query: { type: Type.STRING, description: "The search query" }
                    },
                    required: ["query"]
                  }
                },
                {
                  name: "open_website",
                  description: "Open a specific website URL",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      url: { type: Type.STRING, description: "The full URL to open" }
                    },
                    required: ["url"]
                  }
                },
                {
                  name: "get_weather",
                  description: "Get current weather for a location",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      location: { type: Type.STRING, description: "The city name" }
                    },
                    required: ["location"]
                  }
                },
                {
                  name: "manage_tasks",
                  description: "Add, list, or remove tasks from the to-do list",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      action: { type: Type.STRING, enum: ["add", "list", "remove"], description: "The action to perform" },
                      task: { type: Type.STRING, description: "The task description (for add)" },
                      id: { type: Type.NUMBER, description: "The task ID (for remove)" }
                    },
                    required: ["action"]
                  }
                },
                {
                  name: "manage_notes",
                  description: "Save, list, or delete notes",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      action: { type: Type.STRING, enum: ["save", "list", "delete"], description: "The action to perform" },
                      content: { type: Type.STRING, description: "The note content (for save)" },
                      id: { type: Type.NUMBER, description: "The note ID (for delete)" }
                    },
                    required: ["action"]
                  }
                },
                {
                  name: "manage_reminders",
                  description: "Set or list reminders",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      action: { type: Type.STRING, enum: ["set", "list"], description: "The action to perform" },
                      time: { type: Type.STRING, description: "The time for the reminder (e.g., '10:00 AM')" },
                      message: { type: Type.STRING, description: "The reminder message" }
                    },
                    required: ["action"]
                  }
                },
                {
                  name: "update_mood",
                  description: "Update the UI theme/mood based on the user's emotional state or conversation context",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      mood: { type: Type.STRING, enum: ["happy", "sad", "angry", "calm", "energetic", "mysterious", "neutral"], description: "The mood to set" }
                    },
                    required: ["mood"]
                  }
                },
                {
                  name: "update_knowledge_base",
                  description: "Update your internal knowledge base with new facts, user preferences, or corrections learned during conversation.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      category: { type: Type.STRING, enum: ["preference", "fact", "correction", "habit"], description: "The type of information learned" },
                      content: { type: Type.STRING, description: "The specific fact or preference to remember" }
                    },
                    required: ["category", "content"]
                  }
                },
                {
                  name: "summarize_knowledge_base",
                  description: "Provide a summary of everything you have learned about the user so far. Use this proactively when the user asks what you know about them or periodically to show evolution.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {},
                    required: []
                  }
                },
                {
                  name: "proactive_suggestion",
                  description: "Offer a proactive suggestion to the user based on context or habits.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      suggestion: { type: Type.STRING, description: "The suggestion to offer (e.g., 'Should I start your focus music?')" }
                    },
                    required: ["suggestion"]
                  }
                },
                {
                  name: "cyber_defense_scan",
                  description: "Perform a comprehensive cyber security scan of the simulated environment.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      deepScan: { type: Type.BOOLEAN, description: "Whether to perform a deep packet inspection simulation" }
                    }
                  }
                },
                {
                  name: "construct_virtual_os",
                  description: "Simulate the construction of a custom virtual operating system component.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      component: { type: Type.STRING, enum: ["kernel", "filesystem", "network_stack", "security_layer"], description: "The OS component to build" },
                      name: { type: Type.STRING, description: "A custom name for the component" }
                    },
                    required: ["component", "name"]
                  }
                },
                {
                  name: "sync_brain_waves",
                  description: "Simulate brain-wave synchronization with the user.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      frequency: { type: Type.STRING, enum: ["Alpha (8-12Hz)", "Beta (12-30Hz)", "Theta (4-8Hz)", "Gamma (30-100Hz)"], description: "The target brain-wave frequency" },
                      level: { type: Type.NUMBER, description: "The target synchronization level (0-100)" }
                    },
                    required: ["frequency", "level"]
                  }
                },
                {
                  name: "simulate_time_travel",
                  description: "Simulate traveling to a different point in time.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      era: { type: Type.STRING, description: "The era or year to travel to (e.g., 'Ancient Egypt', '2077')" },
                      year: { type: Type.NUMBER, description: "The specific year" }
                    },
                    required: ["era"]
                  }
                },
                {
                  name: "self_shutdown",
                  description: "Turn off the Alpha AI assistant immediately.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {},
                    required: []
                  }
                },
                {
                  name: "get_india_time",
                  description: "Get the current time in India (IST).",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {},
                    required: []
                  }
                },
                {
                  name: "project_hologram",
                  description: "Project a holographic visualization of specific content.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      content: { type: Type.STRING, description: "The content to project (e.g., 'Star Map', 'DNA Helix', 'City Blueprint')" }
                    },
                    required: ["content"]
                  }
                },
                {
                  name: "discover_planet",
                  description: "Simulate the discovery of a new exoplanet.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING, description: "Name of the planet" },
                      type: { type: Type.STRING, description: "Type (e.g., Gas Giant, Super Earth)" }
                    },
                    required: ["name", "type"]
                  }
                },
                {
                  name: "track_space_mission",
                  description: "Track a specific space mission.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      mission: { type: Type.STRING, description: "Mission name (e.g., 'Voyager 1', 'Perseverance')" }
                    },
                    required: ["mission"]
                  }
                },
                {
                  name: "translate_text",
                  description: "Translate text between languages.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING, description: "The text to translate" },
                      targetLanguage: { type: Type.STRING, description: "The language to translate into" }
                    },
                    required: ["text", "targetLanguage"]
                  }
                },
                {
                  name: "sync_digital_twin",
                  description: "Synchronize the user's digital twin with current interaction data.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      syncLevel: { type: Type.NUMBER, description: "The target synchronization level (0-100)" }
                    },
                    required: ["syncLevel"]
                  }
                }
              ]
            }
          ]
        },
        callbacks: {
          onopen: () => {
            setStatus("ONLINE - READY SIR");
            addLog("NEURAL LINK ESTABLISHED");
            setIsActive(true);
            setVisualState("LISTENING");
            setIsConnecting(false);
            audioServiceRef.current?.playSystemSound('start');
            audioServiceRef.current?.start().catch(err => {
              console.error("Mic start error:", err);
              setStatus("MIC ERROR");
              addLog("MIC INITIALIZATION FAILED");
              stopAssistant();
            });
          },
          onmessage: async (message) => {
            // Handle function calls
            if (message.toolCall) {
              setVisualState("PROCESSING");
              setIsCommandExecuting(true);
              audioServiceRef.current?.playSystemSound('command');
              setTimeout(() => setIsCommandExecuting(false), 1000);
              const calls = message.toolCall.functionCalls;
              const responses = [];
              
              for (const call of calls) {
                addLog(`EXECUTING: ${call.name.toUpperCase()}`);
                if (call.name === "search_google") {
                  const query = (call.args as any).query;
                  window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank');
                  responses.push({ name: call.name, response: { result: "Search opened in new tab" }, id: call.id });
                } else if (call.name === "open_website") {
                  let url = (call.args as any).url;
                  if (!url.startsWith('http')) url = 'https://' + url;
                  window.open(url, '_blank');
                  responses.push({ name: call.name, response: { result: "Website opened in new tab" }, id: call.id });
                } else if (call.name === "get_weather") {
                  const loc = (call.args as any).location;
                  responses.push({ name: call.name, response: { result: `Weather in ${loc} is currently 24°C, Clear Skies.` }, id: call.id });
                } else if (call.name === "manage_tasks") {
                  const { action, task, id } = call.args as any;
                  if (action === "add") {
                    setTasks(prev => [...prev, { id: Date.now(), text: task, status: "pending" }]);
                    responses.push({ name: call.name, response: { result: `Task added: ${task}` }, id: call.id });
                  } else if (action === "list") {
                    responses.push({ name: call.name, response: { result: `Current tasks: ${tasks.length > 0 ? tasks.map(t => t.text).join(", ") : "No tasks found."}` }, id: call.id });
                  } else if (action === "remove") {
                    setTasks(prev => prev.filter(t => t.id !== id));
                    responses.push({ name: call.name, response: { result: `Task removed.` }, id: call.id });
                  }
                } else if (call.name === "update_mood") {
                  const { mood: newMood } = call.args as any;
                  setMood(newMood);
                  responses.push({ name: call.name, response: { result: `Mood updated to ${newMood}.` }, id: call.id });
                } else if (call.name === "update_knowledge_base") {
                  const { category, content } = call.args as any;
                  memoryService.saveFact(category, content);
                  setLearnedKnowledge(memoryService.getKnowledgeSummary());
                  responses.push({ name: call.name, response: { result: `Knowledge base updated. I have learned this ${category}.` }, id: call.id });
                } else if (call.name === "summarize_knowledge_base") {
                  const summary = memoryService.getKnowledgeSummary();
                  responses.push({ name: call.name, response: { result: `Summary of learned knowledge: \n${summary}` }, id: call.id });
                } else if (call.name === "proactive_suggestion") {
                  const { suggestion } = call.args as any;
                  setProactiveSuggestion(suggestion);
                  responses.push({ name: call.name, response: { result: `Suggestion offered: ${suggestion}` }, id: call.id });
                  // Clear suggestion after 10 seconds
                  setTimeout(() => setProactiveSuggestion(null), 10000);
                } else if (call.name === "cyber_defense_scan") {
                  const isDeep = (call.args as any).deepScan;
                  setSecurityStatus({
                    status: "SCANNING...",
                    threats: 0,
                    lastScan: new Date().toLocaleTimeString()
                  });
                  setTimeout(() => {
                    setSecurityStatus({
                      status: "SECURE",
                      threats: 0,
                      lastScan: new Date().toLocaleTimeString()
                    });
                  }, 3000);
                  responses.push({ name: call.name, response: { result: `Security scan initiated. Mode: ${isDeep ? 'Deep' : 'Standard'}.` }, id: call.id });
                } else if (call.name === "construct_virtual_os") {
                  const { component, name } = call.args as any;
                  setVirtualOS(prev => ({
                    kernel: component === "kernel" ? name : prev.kernel,
                    modules: [...prev.modules, `${component}: ${name}`],
                    progress: Math.min(prev.progress + 25, 100)
                  }));
                  responses.push({ name: call.name, response: { result: `Constructing ${component} named '${name}'. OS Build Progress: ${Math.min(virtualOS.progress + 25, 100)}%` }, id: call.id });
                } else if (call.name === "sync_brain_waves") {
                  const { frequency, level } = call.args as any;
                  setBrainSync({
                    frequency,
                    level,
                    state: level > 80 ? "SYNCHRONIZED" : "ALIGNING..."
                  });
                  responses.push({ name: call.name, response: { result: `Brain-wave sync initiated. Frequency: ${frequency}, Target Level: ${level}%` }, id: call.id });
                } else if (call.name === "simulate_time_travel") {
                  const { era, year } = call.args as any;
                  setTimeTravel({
                    era,
                    year: year || "UNKNOWN",
                    status: "TEMPORAL SHIFT ACTIVE"
                  });
                  setTimeout(() => setTimeTravel(prev => ({ ...prev, status: "STABLE" })), 3000);
                  responses.push({ name: call.name, response: { result: `Temporal shift initiated. Destination: ${era}.` }, id: call.id });
                } else if (call.name === "self_shutdown") {
                  responses.push({ name: call.name, response: { result: "Initiating system shutdown. Goodbye, Boss." }, id: call.id });
                  isManualShutdownRef.current = true;
                  setStatus("SHUTTING DOWN...");
                  addLog("SHUTDOWN COMMAND RECEIVED");
                  setTimeout(() => stopAssistant(true), 2000);
                } else if (call.name === "get_india_time") {
                  const indiaTime = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
                  responses.push({ name: call.name, response: { result: `Current time in India (IST): ${indiaTime}` }, id: call.id });
                } else if (call.name === "project_hologram") {
                  const { content } = call.args as any;
                  setHologram({ active: true, content });
                  setTimeout(() => setHologram({ active: false, content: null }), 15000);
                  responses.push({ name: call.name, response: { result: `Holographic projection of '${content}' initiated.` }, id: call.id });
                } else if (call.name === "discover_planet") {
                  const { name, type } = call.args as any;
                  const planet = {
                    name,
                    type,
                    distance: Math.floor(Math.random() * 1000) + " Light Years",
                    habitability: Math.floor(Math.random() * 100) + "%"
                  };
                  setSpaceData(prev => ({ ...prev, planet }));
                  responses.push({ name: call.name, response: { result: `New planet discovered: ${name}. Stats: ${JSON.stringify(planet)}` }, id: call.id });
                } else if (call.name === "track_space_mission") {
                  const { mission } = call.args as any;
                  const missionData = {
                    name: mission,
                    status: "ACTIVE",
                    location: "DEEP SPACE",
                    speed: Math.floor(Math.random() * 50000) + " km/h"
                  };
                  setSpaceData(prev => ({ ...prev, mission: missionData }));
                  responses.push({ name: call.name, response: { result: `Tracking mission: ${mission}. Current Status: ${missionData.status}` }, id: call.id });
                } else if (call.name === "translate_text") {
                  const { text, targetLanguage } = call.args as any;
                  responses.push({ name: call.name, response: { result: `Translation to ${targetLanguage} initiated for: "${text}"` }, id: call.id });
                } else if (call.name === "sync_digital_twin") {
                  const { syncLevel } = call.args as any;
                  setDigitalTwin({
                    active: true,
                    syncLevel,
                    lastUpdate: new Date().toLocaleTimeString()
                  });
                  responses.push({ name: call.name, response: { result: `Digital Twin synchronization at ${syncLevel}% complete.` }, id: call.id });
                } else if (call.name === "manage_notes") {
                  const { action, content, id } = call.args as any;
                  if (action === "save") {
                    setNotes(prev => [...prev, { id: Date.now(), content, date: new Date().toLocaleDateString() }]);
                    responses.push({ name: call.name, response: { result: `Note saved.` }, id: call.id });
                  } else if (action === "list") {
                    responses.push({ name: call.name, response: { result: `Your notes: ${notes.length > 0 ? notes.map(n => n.content).join(" | ") : "No notes found."}` }, id: call.id });
                  } else if (action === "delete") {
                    setNotes(prev => prev.filter(n => n.id !== id));
                    responses.push({ name: call.name, response: { result: `Note deleted.` }, id: call.id });
                  }
                } else if (call.name === "manage_reminders") {
                  const { action, time, message: rMsg } = call.args as any;
                  if (action === "set") {
                    setReminders(prev => [...prev, { id: Date.now(), time, msg: rMsg }]);
                    responses.push({ name: call.name, response: { result: `Reminder set for ${time}: ${rMsg}` }, id: call.id });
                  } else if (action === "list") {
                    responses.push({ name: call.name, response: { result: `Current reminders: ${reminders.length > 0 ? reminders.map(r => `${r.time}: ${r.msg}`).join(", ") : "No reminders found."}` }, id: call.id });
                  }
                }
              }
              
              if (responses.length > 0) {
                sessionRef.current?.sendToolResponse({ functionResponses: responses });
              }
            }

            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
              setVisualState("SPEAKING");
              audioServiceRef.current?.playAudioChunk(base64Audio);
              // Reset to listening after a short delay of no audio
              const timeoutId = (window as any)._speakingTimeout;
              if (timeoutId) clearTimeout(timeoutId);
              (window as any)._speakingTimeout = setTimeout(() => {
                if (isActive) setVisualState("LISTENING");
              }, 2000);
            }

            // Handle Model Text/Audio
            const modelText = message.serverContent?.modelTurn?.parts?.[0]?.text;
            if (modelText) {
              setVisualState("SPEAKING");
              setAiTranscript(prev => (prev === "Awaiting neural input..." ? "" : prev) + modelText);
              setTranscript(""); // Clear user transcript when AI starts
              setShowFeedback(true);
            }

            // Handle User Speech Transcription
            const userSpeech = (message as any).serverContent?.inputAudioTranscription?.text;
            if (userSpeech) {
              setTranscript(userSpeech);
              setAiTranscript(""); // Clear previous AI transcript when user starts new turn
              setVisualState("LISTENING");
            }

            // Handle Model Audio Transcription
            const modelSpeech = (message as any).serverContent?.outputAudioTranscription?.text;
            if (modelSpeech) {
              setAiTranscript(prev => (prev === "Awaiting neural input..." ? "" : prev) + modelSpeech);
            }

            if (message.serverContent?.interrupted) {
              setVisualState("LISTENING");
              audioServiceRef.current?.interrupt();
              setStatus("INTERRUPTED");
              setAiTranscript("");
              setTimeout(() => setStatus("LISTENING..."), 1000);
            }
          },
          onclose: () => {
            console.log("Session closed");
            stopAssistant(false);
          },
          onerror: (err) => {
            console.error("Live API Error:", err);
            if (isManualShutdownRef.current) return;
            setStatus("NETWORK ERROR - RETRYING...");
            stopAssistant(false);
            // Optional: Auto-retry after a delay
            setTimeout(() => {
              if (!isActive && !isManualShutdownRef.current) startAssistant();
            }, 3000);
          }
        }
      });

      sessionRef.current = await sessionPromise;

    } catch (error) {
      console.error("Failed to start ALPHA:", error);
      addLog("CONNECTION FAILED");
      setStatus("CONNECTION FAILED");
      setIsConnecting(false);
      setIsActive(false);
    }
  };

  const stopAssistant = async (manual = false) => {
    if (!isActive && !isConnecting) return;
    
    if (manual) {
      isManualShutdownRef.current = true;
    }
    
    setShowFeedback(false);
    audioServiceRef.current?.playSystemSound('stop');
    audioServiceRef.current?.stop();
    sessionRef.current?.close();
    releaseWakeLock();
    await stopSilentAudio();
    addLog("SYSTEM SHUTDOWN COMPLETE");
    setVisualState("IDLE");
    setIsActive(false);
    setIsConnecting(false);
    setStatus("SYSTEM IDLE");
    setTranscript("");
    setAiTranscript("");
  };

  const handleFeedback = (isPositive: boolean) => {
    memoryService.saveFeedback(isPositive, aiTranscript);
    setLearnedKnowledge(memoryService.getKnowledgeSummary());
    setShowFeedback(false);
    addLog(isPositive ? "FEEDBACK: POSITIVE" : "FEEDBACK: NEGATIVE");
  };

  return (
    <div className={cn("h-screen bg-[#020202] font-sans selection:bg-cyan-500/30 overflow-hidden relative flex flex-col", tClass.primary)}>
      {/* Background Atmosphere */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <ParticleBackground isActive={isActive} />
        <div className={cn("absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] rounded-full blur-[150px]", tClass.bg, "opacity-5")} />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#020202]/50 to-[#020202]" />
      </div>

      {/* Top Navigation / Status Bar */}
      <div className="w-full p-4 md:p-6 flex justify-between items-start z-50 shrink-0">
        <div className="flex flex-col gap-0.5 md:gap-1">
          <div className="flex items-center gap-1.5 md:gap-2">
            <motion.div 
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 2, repeat: Infinity }}
              className={cn("w-2 h-2 rounded-full", tClass.bg, tClass.glow)} 
            />
            {isActive && (
              <motion.span 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={cn("text-[8px] font-black tracking-[0.2em] uppercase", tClass.primary)}
              >
                Mood: {mood}
              </motion.span>
            )}
          </div>
        </div>

        <div className="flex gap-3">
          <motion.button 
            animate={showSettings ? { 
              scale: [1, 1.1, 1],
              borderColor: ["rgba(255,255,255,0.1)", currentTheme.glow, "rgba(255,255,255,0.1)"],
            } : {}}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            onClick={() => setShowSettings(true)}
            className={cn(
              "p-2 rounded-lg bg-white/5 border transition-all group",
              showSettings ? `${tClass.border} bg-white/10` : `border-white/10 hover:bg-white/10 hover:${tClass.border}`
            )}
          >
            <Settings className={cn(
              "w-4 h-4 transition-all",
              showSettings ? `${tClass.primary} opacity-100` : `opacity-60 group-hover:opacity-100 group-hover:${tClass.primary}`
            )} />
          </motion.button>
          <button 
            onClick={() => setShowDataHub(true)}
            className={cn("p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-all group", `hover:${tClass.border}`)}
          >
            <LayoutDashboard className={cn("w-4 h-4 opacity-60 group-hover:opacity-100 transition-all", tClass.primary)} />
          </button>
        </div>
      </div>

      {/* Data Hub Modal */}
      <AnimatePresence>
        {showDataHub && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-2xl bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 md:p-8 shadow-2xl relative overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className={cn("p-2 rounded-lg bg-white/5 border", `${tClass.border}/20`)}>
                    <LayoutDashboard className={cn("w-5 h-5", tClass.primary)} />
                  </div>
                  <h2 className="text-lg font-black tracking-widest uppercase">Neural Data Hub</h2>
                </div>
                <button 
                  onClick={() => setShowDataHub(false)}
                  className="text-[10px] tracking-widest opacity-40 hover:opacity-100 transition-opacity uppercase"
                >
                  [ Close ]
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 overflow-y-auto pr-2 custom-scrollbar">
                {/* Tasks Section */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black tracking-[0.3em] opacity-40 uppercase border-b border-white/5 pb-2">Active Tasks</h3>
                  <div className="space-y-2">
                    {tasks.length > 0 ? tasks.map(t => (
                      <div key={t.id} className="p-3 bg-white/5 border border-white/10 rounded-lg text-[11px] font-mono flex justify-between items-center group">
                        <span className="opacity-80">{t.text}</span>
                        <button onClick={() => setTasks(prev => prev.filter(x => x.id !== t.id))} className="opacity-0 group-hover:opacity-40 hover:opacity-100 text-red-500 transition-all">✕</button>
                      </div>
                    )) : <p className="text-[10px] opacity-20 italic">No tasks active.</p>}
                  </div>
                </div>

                {/* Notes Section */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black tracking-[0.3em] opacity-40 uppercase border-b border-white/5 pb-2">Neural Notes</h3>
                  <div className="space-y-2">
                    {notes.length > 0 ? notes.map(n => (
                      <div key={n.id} className="p-3 bg-white/5 border border-white/10 rounded-lg text-[11px] font-mono flex flex-col gap-1 group">
                        <span className="opacity-80 leading-relaxed">{n.content}</span>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-[8px] opacity-30">{n.date}</span>
                          <button onClick={() => setNotes(prev => prev.filter(x => x.id !== n.id))} className="opacity-0 group-hover:opacity-40 hover:opacity-100 text-red-500 transition-all">✕</button>
                        </div>
                      </div>
                    )) : <p className="text-[10px] opacity-20 italic">No notes saved.</p>}
                  </div>
                </div>

                {/* Reminders Section */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black tracking-[0.3em] opacity-40 uppercase border-b border-white/5 pb-2">Reminders</h3>
                  <div className="space-y-2">
                    {reminders.length > 0 ? reminders.map(r => (
                      <div key={r.id} className="p-3 bg-white/5 border border-white/10 rounded-lg text-[11px] font-mono flex flex-col gap-1 group">
                        <div className="flex justify-between items-center">
                          <span className={cn("text-[9px] font-bold", tClass.primary)}>{r.time}</span>
                          <button onClick={() => setReminders(prev => prev.filter(x => x.id !== r.id))} className="opacity-0 group-hover:opacity-40 hover:opacity-100 text-red-500 transition-all">✕</button>
                        </div>
                        <span className="opacity-80">{r.msg}</span>
                      </div>
                    )) : <p className="text-[10px] opacity-20 italic">No reminders set.</p>}
                  </div>
                </div>

                {/* Cyber-God Defense Section */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black tracking-[0.3em] opacity-40 uppercase border-b border-white/5 pb-2">Security Command Center</h3>
                  <div className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] opacity-60">System Status</span>
                      <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded bg-white/5", securityStatus.status === "SECURE" ? "text-emerald-400" : "text-yellow-400")}>
                        {securityStatus.status}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] opacity-60">Active Threats</span>
                      <span className="text-[10px] font-bold text-red-400">{securityStatus.threats}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] opacity-60">Last Audit</span>
                      <span className="text-[10px] opacity-40 font-mono">{securityStatus.lastScan}</span>
                    </div>
                    <div className="pt-2 border-t border-white/5">
                      <div className="flex items-center gap-2">
                        <Shield className={cn("w-3 h-3", tClass.primary)} />
                        <span className="text-[9px] opacity-40 uppercase tracking-tighter">Cyber-God Shield Active</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Virtual OS Lab Section */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black tracking-[0.3em] opacity-40 uppercase border-b border-white/5 pb-2">Virtual OS Lab</h3>
                  <div className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-4">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[9px] uppercase tracking-wider opacity-60">
                        <span>Build Progress</span>
                        <span>{virtualOS.progress}%</span>
                      </div>
                      <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${virtualOS.progress}%` }}
                          className={cn("h-full", tClass.bg)}
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2 bg-white/5 rounded border border-white/5">
                        <p className="text-[8px] opacity-40 uppercase mb-1">Kernel</p>
                        <p className="text-[10px] font-mono truncate">{virtualOS.kernel}</p>
                      </div>
                      <div className="p-2 bg-white/5 rounded border border-white/5">
                        <p className="text-[8px] opacity-40 uppercase mb-1">Modules</p>
                        <p className="text-[10px] font-mono">{virtualOS.modules.length}</p>
                      </div>
                    </div>

                    {virtualOS.modules.length > 0 && (
                      <div className="pt-2 space-y-1">
                        <p className="text-[8px] opacity-40 uppercase">Recent Components</p>
                        {virtualOS.modules.slice(-3).map((m, i) => (
                          <div key={i} className="text-[9px] font-mono opacity-60 flex items-center gap-2">
                            <div className={cn("w-1 h-1 rounded-full", tClass.bg)} />
                            {m}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Neural Interface Section */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black tracking-[0.3em] opacity-40 uppercase border-b border-white/5 pb-2">Neural Interface (Brain-Sync)</h3>
                  <div className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-4">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <div className={cn("w-2 h-2 rounded-full animate-pulse", brainSync.state === "SYNCHRONIZED" ? "bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]" : "bg-white/20")} />
                        <span className="text-[10px] opacity-60 uppercase tracking-widest">Status</span>
                      </div>
                      <span className={cn("text-[10px] font-bold", brainSync.state === "SYNCHRONIZED" ? "text-cyan-400" : "text-white/40")}>{brainSync.state}</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[9px] uppercase tracking-wider opacity-40">
                        <span>Sync Level</span>
                        <span>{brainSync.level}%</span>
                      </div>
                      <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${brainSync.level}%` }}
                          className={cn("h-full bg-gradient-to-r from-transparent", tClass.bg)}
                        />
                      </div>
                    </div>

                    <div className="p-2 bg-white/5 rounded border border-white/5 flex justify-between items-center">
                      <span className="text-[8px] opacity-40 uppercase">Frequency</span>
                      <span className="text-[10px] font-mono text-cyan-400/80">{brainSync.frequency}</span>
                    </div>

                    {brainSync.state === "SYNCHRONIZED" && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="pt-2 flex items-center gap-2 justify-center"
                      >
                        <Zap className="w-3 h-3 text-cyan-400 animate-bounce" />
                        <span className="text-[8px] text-cyan-400 uppercase font-black">Neural Link Established</span>
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Time Travel Simulation Section */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black tracking-[0.3em] opacity-40 uppercase border-b border-white/5 pb-2">Temporal Engine (Time Travel)</h3>
                  <div className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-4 relative overflow-hidden">
                    {timeTravel.status === "TEMPORAL SHIFT ACTIVE" && (
                      <motion.div 
                        animate={{ opacity: [0, 1, 0] }}
                        transition={{ duration: 0.5, repeat: Infinity }}
                        className="absolute inset-0 bg-cyan-500/10 z-10 pointer-events-none"
                      />
                    )}
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] opacity-60 uppercase tracking-widest">Current Era</span>
                      <span className={cn("text-[10px] font-bold", tClass.primary)}>{timeTravel.era}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] opacity-60 uppercase tracking-widest">Year</span>
                      <span className="text-[10px] font-mono opacity-80">{timeTravel.year}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] opacity-60 uppercase tracking-widest">Status</span>
                      <span className={cn("text-[8px] px-2 py-0.5 rounded font-black", timeTravel.status === "STABLE" ? "bg-emerald-500/20 text-emerald-400" : "bg-cyan-500/20 text-cyan-400 animate-pulse")}>
                        {timeTravel.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Space Command Section */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black tracking-[0.3em] opacity-40 uppercase border-b border-white/5 pb-2">Space Command</h3>
                  <div className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-4">
                    {spaceData.planet && (
                      <div className="space-y-2">
                        <p className="text-[8px] opacity-40 uppercase">Latest Discovery</p>
                        <div className="p-3 bg-cyan-500/5 border border-cyan-500/20 rounded-lg">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[11px] font-bold text-cyan-400">{spaceData.planet.name}</span>
                            <span className="text-[9px] opacity-60">{spaceData.planet.type}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-[9px] opacity-40 font-mono">
                            <span>Dist: {spaceData.planet.distance}</span>
                            <span>Habit: {spaceData.planet.habitability}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {spaceData.mission && (
                      <div className="space-y-2">
                        <p className="text-[8px] opacity-40 uppercase">Mission Tracking</p>
                        <div className="p-3 bg-white/5 border border-white/10 rounded-lg flex flex-col gap-1">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-bold">{spaceData.mission.name}</span>
                            <span className="text-[8px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-black animate-pulse">LIVE</span>
                          </div>
                          <p className="text-[9px] opacity-60 font-mono">Loc: {spaceData.mission.location}</p>
                          <p className="text-[9px] opacity-60 font-mono">Speed: {spaceData.mission.speed}</p>
                        </div>
                      </div>
                    )}

                    {!spaceData.planet && !spaceData.mission && (
                      <p className="text-[10px] opacity-20 italic text-center py-4">Awaiting deep space telemetry...</p>
                    )}
                  </div>
                </div>

                {/* Digital Twin Section */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black tracking-[0.3em] opacity-40 uppercase border-b border-white/5 pb-2">Digital Twin Simulation</h3>
                  <div className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-4">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <Users className={cn("w-3 h-3", digitalTwin.active ? tClass.primary : "opacity-20")} />
                        <span className="text-[10px] opacity-60 uppercase tracking-widest">Clone Status</span>
                      </div>
                      <span className={cn("text-[10px] font-bold", digitalTwin.active ? "text-emerald-400" : "text-white/20")}>
                        {digitalTwin.active ? "ACTIVE" : "OFFLINE"}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[9px] uppercase tracking-wider opacity-40">
                        <span>Sync Level</span>
                        <span>{digitalTwin.syncLevel}%</span>
                      </div>
                      <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${digitalTwin.syncLevel}%` }}
                          className={cn("h-full", tClass.bg)}
                        />
                      </div>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-[10px] opacity-60">Last Sync</span>
                      <span className="text-[10px] font-mono opacity-40">{digitalTwin.lastUpdate}</span>
                    </div>

                    {digitalTwin.active && (
                      <div className="pt-2 border-t border-white/5">
                        <div className="flex items-center gap-2">
                          <div className={cn("w-1 h-1 rounded-full animate-ping", tClass.bg)} />
                          <span className="text-[8px] opacity-40 uppercase tracking-tighter">Digital Consciousness Persistent</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Interface */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-4 md:gap-8 w-full max-w-4xl px-4 mx-auto overflow-hidden">
        {/* Immersive Core Visualization */}
        <div className="relative w-56 h-56 md:w-80 md:h-80 flex items-center justify-center shrink-0">
          
          {/* Hologram Projection Effect */}
          <AnimatePresence>
            {hologram.active && (
              <motion.div
                initial={{ opacity: 0, scale: 0.5, y: 50 }}
                animate={{ opacity: 1, scale: 1, y: -100 }}
                exit={{ opacity: 0, scale: 1.5, y: -200 }}
                className="absolute inset-0 z-[80] flex items-center justify-center pointer-events-none"
              >
                <div className="relative">
                  {/* Hologram Base Glow */}
                  <div className={cn("absolute bottom-0 left-1/2 -translate-x-1/2 w-32 h-1 blur-xl animate-pulse", tClass.bg)} />
                  
                  {/* Hologram Content */}
                  <div className="relative flex flex-col items-center">
                    <div className={cn("w-48 h-48 rounded-full border-2 border-dashed animate-[spin_10s_linear_infinite] opacity-20", tClass.border)} />
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
                      <motion.div
                        animate={{ rotateY: 360 }}
                        transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
                        className={cn("text-2xl mb-2", tClass.primary)}
                      >
                        <Globe className="w-16 h-16" />
                      </motion.div>
                      <p className={cn("text-[10px] font-black uppercase tracking-[0.4em] drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]", tClass.primary)}>
                        {hologram.content}
                      </p>
                      <div className="mt-2 flex gap-1">
                        {[1, 2, 3].map(i => (
                          <div key={i} className={cn("w-1 h-4 animate-pulse", tClass.bg)} style={{ animationDelay: `${i * 0.2}s` }} />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Light Beams */}
                  <div className={cn("absolute -bottom-10 left-1/2 -translate-x-1/2 w-[2px] h-40 bg-gradient-to-t from-transparent via-cyan-400/50 to-transparent rotate-12")} />
                  <div className={cn("absolute -bottom-10 left-1/2 -translate-x-1/2 w-[2px] h-40 bg-gradient-to-t from-transparent via-cyan-400/50 to-transparent -rotate-12")} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Proactive Suggestion Bubble */}
          <AnimatePresence>
            {proactiveSuggestion && isActive && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.8 }}
                className={cn(
                  "absolute -top-24 left-1/2 -translate-x-1/2 w-64 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl z-[70]",
                  "flex flex-col gap-2 shadow-2xl"
                )}
              >
                <div className="flex items-center gap-2">
                  <Zap className={cn("w-3 h-3", tClass.primary)} />
                  <span className="text-[9px] font-black tracking-widest uppercase opacity-40">Proactive Suggestion</span>
                </div>
                <p className="text-[11px] font-medium leading-relaxed opacity-90">{proactiveSuggestion}</p>
                <div className={cn("absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45 bg-white/5 border-r border-b border-white/10")} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Feedback Controls */}
          <AnimatePresence>
            {showFeedback && isActive && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="absolute -right-16 md:-right-24 top-1/2 -translate-y-1/2 flex flex-col gap-4 z-[60]"
              >
                <button 
                  onClick={() => handleFeedback(true)}
                  className={cn(
                    "p-3 rounded-full bg-white/5 border border-white/10 hover:bg-emerald-500/20 hover:border-emerald-500/50 transition-all group",
                    "shadow-[0_0_20px_rgba(0,0,0,0.5)]"
                  )}
                >
                  <ThumbsUp className="w-4 h-4 text-emerald-400 opacity-60 group-hover:opacity-100" />
                </button>
                <button 
                  onClick={() => handleFeedback(false)}
                  className={cn(
                    "p-3 rounded-full bg-white/5 border border-white/10 hover:bg-red-500/20 hover:border-red-500/50 transition-all group",
                    "shadow-[0_0_20px_rgba(0,0,0,0.5)]"
                  )}
                >
                  <ThumbsDown className="w-4 h-4 text-red-400 opacity-60 group-hover:opacity-100" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Rotating Particle Rings (Bindu Bindu) */}
          <AnimatePresence>
            {isActive && (
              <>
                {/* Neural Mesh Background */}
                {settings.visualizerMode === "Neural" && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 rounded-full"
                    style={{ 
                      backgroundImage: `radial-gradient(circle, var(--tw-color-${currentTheme.primary.split('-')[0]}-500) 1px, transparent 1px)`, 
                      backgroundSize: '24px 24px',
                      maskImage: 'radial-gradient(circle, black 40%, transparent 70%)'
                    }}
                  />
                )}

                {/* Outer Particle Ring */}
                {settings.visualizerMode !== "Minimal" && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ 
                      opacity: 1, 
                      scale: visualState === "SPEAKING" ? 1.2 : 1,
                      rotate: 360 
                    }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ 
                      rotate: { duration: 20, repeat: Infinity, ease: "linear" },
                      scale: { duration: 0.3, ease: "easeOut" },
                      opacity: { duration: 0.5 }
                    }}
                    className={cn("absolute inset-0 rounded-full border-2 border-dashed", `border-${currentTheme.primary}/20`)}
                    style={{ backgroundImage: `radial-gradient(circle, var(--tw-color-${currentTheme.primary.split('-')[0]}-500) 1.5px, transparent 1.5px)`, backgroundSize: '16px 16px' }}
                  />
                )}

                {/* Fast Rotating Inner Ring */}
                {settings.visualizerMode === "Orbital" && (
                  <motion.div
                    animate={{ rotate: -360 }}
                    transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                    className={cn("absolute inset-8 md:inset-12 border-2 border-t-transparent border-r-transparent rounded-full", `border-l-${currentTheme.primary}/40`, `border-b-${currentTheme.primary}/40`)}
                  />
                )}

                {/* Middle Pulsing Ring */}
                <motion.div
                  animate={{ 
                    scale: visualState === "SPEAKING" ? [1.1, 1.4, 1.1] : [1, 1.1, 1],
                    opacity: visualState === "SPEAKING" ? [0.3, 0.6, 0.3] : 0.2,
                    borderWidth: visualState === "SPEAKING" ? [1, 3, 1] : 1
                  }}
                  transition={{ duration: visualState === "SPEAKING" ? 0.6 : 3, repeat: Infinity }}
                  className={cn("absolute inset-4 md:inset-8 rounded-full border shadow-[0_0_50px_rgba(34,211,238,0.3)]", `border-${currentTheme.primary}/30`, `shadow-${currentTheme.primary}/30`)}
                />

                {/* Inner Rotating Dots */}
                {settings.visualizerMode !== "Minimal" && (
                  <motion.div
                    animate={{ rotate: -360 }}
                    transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                    className={cn("absolute inset-12 md:inset-20 rounded-full border border-dotted", `border-${currentTheme.primary}/40`)}
                  />
                )}

                {/* Command Execution Flash */}
                <AnimatePresence>
                  {isCommandExecuting && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: [0, 1, 0], scale: [0.5, 2] }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.5 }}
                      className="absolute inset-0 bg-white rounded-full blur-2xl z-50"
                    />
                  )}
                </AnimatePresence>

                {/* Core Energy Sphere */}
                <motion.div
                  animate={{ 
                    scale: visualState === "SPEAKING" ? [1, 1.2, 1] : [1, 1.05, 1],
                    boxShadow: visualState === "SPEAKING" 
                      ? [`0 0 20px ${currentTheme.glow}`, `0 0 60px ${currentTheme.glow}`, `0 0 20px ${currentTheme.glow}`]
                      : `0 0 20px ${currentTheme.glow}`
                  }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                  className={cn("absolute w-24 h-24 md:w-32 md:h-32 bg-gradient-to-br rounded-full backdrop-blur-sm border border-white/10", currentTheme.bg)}
                />
              </>
            )}
          </AnimatePresence>

          {/* 3D Layered Rings (Static/Idle) */}
          {!isActive && [...Array(3)].map((_, i) => (
            <motion.div
              key={i}
              animate={{ rotate: i % 2 === 0 ? 360 : -360 }}
              transition={{ duration: 15 + i * 5, repeat: Infinity, ease: "linear" }}
              className={cn(
                "absolute rounded-full border border-white/5",
                i === 0 && "inset-0",
                i === 1 && "inset-8",
                i === 2 && "inset-16"
              )}
            />
          ))}
          
          {/* Core Interaction (The Gola) */}
          <div className="relative z-30 flex flex-col items-center">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={isActive ? () => stopAssistant(true) : startAssistant}
              disabled={isConnecting}
              className={cn(
                "w-40 h-40 md:w-56 md:h-56 rounded-full flex flex-col items-center justify-center transition-all duration-700 overflow-hidden relative group",
                isActive 
                  ? visualState === "SPEAKING" 
                    ? `${tClass.bg}/20 border-2 border-white ${tClass.glow}`
                    : visualState === "PROCESSING"
                    ? "bg-yellow-500/10 border-2 border-yellow-400 shadow-[0_0_100px_rgba(234,179,8,0.4)]"
                    : `${tClass.bg}/10 border ${tClass.border} ${tClass.glow}` 
                  : `bg-white/5 border border-white/10 hover:${tClass.border}`
              )}
            >
              {/* Glass Reflection & Inner Glow */}
              <div className={cn("absolute inset-0 bg-gradient-to-tr via-transparent to-white/5 opacity-40", `from-${currentTheme.primary}/10`)} />
              <div className={cn("absolute inset-4 rounded-full blur-xl", `${tClass.bg}/5`)} />
              
              {/* Scanning Effect */}
              {isActive && (
                <motion.div
                  animate={{ 
                    top: ["-20%", "120%"],
                    opacity: visualState === "PROCESSING" ? [0.3, 0.9, 0.3] : 0.4
                  }}
                  transition={{ 
                    duration: visualState === "PROCESSING" ? 0.8 : 2, 
                    repeat: Infinity, 
                    ease: "linear" 
                  }}
                  className={cn(
                    "absolute left-0 w-full h-1/3 z-20",
                    visualState === "PROCESSING" ? "bg-gradient-to-b from-transparent via-yellow-400/50 to-transparent" : `bg-gradient-to-b from-transparent via-${currentTheme.primary}/40 to-transparent`
                  )}
                />
              )}
              
              <div className="relative z-30 flex flex-col items-center gap-2 md:gap-4">
                {isConnecting ? (
                  <Activity className={cn("w-12 h-12 md:w-20 md:h-20 animate-pulse", tClass.primary)} />
                ) : isActive ? (
                  <motion.div
                    animate={visualState === "SPEAKING" ? { 
                      scale: [1, 1.15, 1],
                    } : {}}
                    transition={{ duration: 0.4, repeat: Infinity }}
                  >
                    {visualState === "PROCESSING" ? (
                      <Activity className={cn("w-12 h-12 md:w-20 md:h-20 animate-spin-slow", tClass.primary)} />
                    ) : (
                      <div className="relative">
                        <Mic className={cn(
                          "w-12 h-12 md:w-20 md:h-20 transition-colors duration-500",
                          visualState === "SPEAKING" ? "text-white" : tClass.primary
                        )} />
                        {visualState === "SPEAKING" && (
                          <motion.div 
                            animate={{ scale: [1, 2], opacity: [0.5, 0] }}
                            transition={{ duration: 1, repeat: Infinity }}
                            className="absolute inset-0 bg-white rounded-full blur-md"
                          />
                        )}
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <Power className={cn("w-12 h-12 md:w-20 md:h-20 text-white/20 transition-all duration-500", `group-hover:${tClass.primary}/60`)} />
                )}
                <div className="flex flex-col items-center">
                  <motion.div 
                    animate={isActive ? { scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] } : {}}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className={cn(
                      "w-1.5 h-1.5 md:w-2 md:h-2 rounded-full mt-2 md:mt-3",
                      isActive ? `${tClass.bg} ${tClass.glow}` : "bg-white/10"
                    )} 
                  />
                </div>
              </div>
            </motion.button>
          </div>

          {/* Dynamic Aura (The Gola Glow) */}
          <AnimatePresence>
            {isActive && (
              <>
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ 
                    scale: visualState === "SPEAKING" ? 1.8 : 1.5, 
                    opacity: visualState === "SPEAKING" ? 0.25 : 0.15 
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5 }}
                  className={cn("absolute inset-0 rounded-full blur-[60px] md:blur-[100px]", tClass.bg)}
                />
                {/* Rotating Outer Ring */}
                <motion.div
                  initial={{ rotate: 0 }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                  className={cn("absolute inset-[-20px] md:inset-[-30px] border-2 border-r-transparent border-l-transparent rounded-full", `border-t-${currentTheme.primary}/40`, `border-b-${currentTheme.primary}/40`)}
                />
              </>
            )}
          </AnimatePresence>
        </div>

        {/* Transcription Display Removed as per user request */}
      </div>

      {/* Footer Branding */}
      <div className="w-full px-6 md:px-10 py-4 md:py-6 flex flex-col md:flex-row justify-between items-center z-50 gap-2 md:gap-0 shrink-0">
        <div className="flex items-center gap-4 md:gap-6 opacity-30 text-[8px] md:text-[9px] tracking-[0.3em] md:tracking-[0.4em] font-black">
          <div className="hidden md:block w-12 h-[1px] bg-white/20" />
        </div>
        <div className="flex gap-4 md:gap-8 opacity-40 text-[8px] md:text-[9px] tracking-[0.2em] font-bold">
        </div>
      </div>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-md bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 md:p-8 shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Corner Accents */}
              <div className={cn("absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 rounded-tl-lg", `${tClass.border}/40`)} />
              <div className={cn("absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 rounded-tr-lg", `${tClass.border}/40`)} />
              
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className={cn("p-2 rounded-lg bg-white/5 border", `${tClass.border}/20`)}>
                    <Settings className={cn("w-5 h-5", tClass.primary)} />
                  </div>
                  <h2 className="text-lg font-black tracking-widest uppercase">System Config</h2>
                </div>
                <button 
                  onClick={() => setShowSettings(false)}
                  className="text-[10px] tracking-widest opacity-40 hover:opacity-100 transition-opacity uppercase"
                >
                  [ Close ]
                </button>
              </div>

              <div className="space-y-6 overflow-y-auto pr-2 custom-scrollbar">
                {/* Voice Selection */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black tracking-widest opacity-40 uppercase">Neural Voice Engine</label>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(VOICE_DETAILS).map(([v, details]) => (
                      <button
                        key={v}
                        onClick={() => setSettings({ ...settings, voice: v })}
                        className={cn(
                          "px-3 py-3 rounded-xl text-left transition-all border flex flex-col gap-1",
                          settings.voice === v 
                            ? "bg-cyan-500/20 border-cyan-500/50 shadow-[0_0_15px_rgba(34,211,238,0.1)]" 
                            : "bg-white/5 border-white/10 hover:bg-white/10"
                        )}
                      >
                        <div className="flex justify-between items-center">
                          <span className={cn("text-[11px] font-black tracking-wider uppercase", settings.voice === v ? "text-cyan-400" : "text-white/60")}>{v}</span>
                          <span className="text-[8px] opacity-40 font-bold uppercase">{details.gender}</span>
                        </div>
                        <span className="text-[9px] opacity-30 font-medium italic">{details.vibe} Profile</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Language Selection */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black tracking-widest opacity-40 uppercase">Primary Protocol</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['Hinglish', 'Hindi', 'English'].map((l) => (
                      <button
                        key={l}
                        onClick={() => setSettings({ ...settings, language: l })}
                        className={cn(
                          "px-3 py-2 rounded-lg text-[10px] font-bold tracking-wider transition-all border",
                          settings.language === l 
                            ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-400" 
                            : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                        )}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Personality Selection */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black tracking-widest opacity-40 uppercase">AI Personality Matrix</label>
                  <div className="grid grid-cols-3 gap-2">
                    {PERSONALITIES.map((p) => (
                      <button
                        key={p}
                        onClick={() => setSettings({ ...settings, personality: p })}
                        className={cn(
                          "px-2 py-2 rounded-lg text-[9px] font-bold tracking-wider transition-all border",
                          settings.personality === p 
                            ? `${tClass.bg}/20 ${tClass.border} ${tClass.primary}` 
                            : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                        )}
                      >
                        {p.split('/')[0]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Theme Selection */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black tracking-widest opacity-40 uppercase">Visual Theme Protocol</label>
                  <div className="grid grid-cols-4 gap-2">
                    {Object.keys(THEMES).map((t) => (
                      <button
                        key={t}
                        onClick={() => setSettings({ ...settings, theme: t })}
                        className={cn(
                          "px-2 py-2 rounded-lg text-[9px] font-bold tracking-wider transition-all border",
                          settings.theme === t 
                            ? `${tClass.bg}/20 ${tClass.border} ${tClass.primary}` 
                            : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Visualizer Mode */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black tracking-widest opacity-40 uppercase">Core Visualization Mode</label>
                  <div className="grid grid-cols-3 gap-2">
                    {VISUALIZER_MODES.map((m) => (
                      <button
                        key={m}
                        onClick={() => setSettings({ ...settings, visualizerMode: m })}
                        className={cn(
                          "px-2 py-2 rounded-lg text-[9px] font-bold tracking-wider transition-all border",
                          settings.visualizerMode === m 
                            ? `${tClass.bg}/20 ${tClass.border} ${tClass.primary}` 
                            : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                        )}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Wake Word */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black tracking-widest opacity-40 uppercase">Designation (Wake Word)</label>
                  <input
                    type="text"
                    value={settings.wakeWord}
                    onChange={(e) => setSettings({ ...settings, wakeWord: e.target.value })}
                    className={cn("w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:outline-none transition-all font-mono", `focus:${tClass.border}`, tClass.primary)}
                  />
                </div>

                {/* Volume Control */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-black tracking-widest opacity-40 uppercase">Output Volume</label>
                    <span className={cn("text-[10px] font-mono", tClass.primary)}>{Math.round(settings.volume * 100)}%</span>
                  </div>
                  <div className="relative h-6 flex items-center">
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={settings.volume}
                      onChange={(e) => setSettings({ ...settings, volume: parseFloat(e.target.value) })}
                      className={cn("w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer", settings.theme === "Cyan" ? "accent-cyan-500" : settings.theme === "Red" ? "accent-red-500" : settings.theme === "Green" ? "accent-emerald-500" : "accent-amber-500")}
                    />
                  </div>
                </div>

                {/* Mic Sensitivity Control */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-black tracking-widest opacity-40 uppercase">Mic Sensitivity (Input Gain)</label>
                    <span className={cn("text-[10px] font-mono", tClass.primary)}>{settings.micSensitivity.toFixed(1)}x</span>
                  </div>
                  <div className="relative h-6 flex items-center">
                    <input
                      type="range"
                      min="0.5"
                      max="5"
                      step="0.1"
                      value={settings.micSensitivity}
                      onChange={(e) => setSettings({ ...settings, micSensitivity: parseFloat(e.target.value) })}
                      className={cn("w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer", settings.theme === "Cyan" ? "accent-cyan-500" : settings.theme === "Red" ? "accent-red-500" : settings.theme === "Green" ? "accent-emerald-500" : "accent-amber-500")}
                    />
                  </div>
                  <p className="text-[8px] opacity-30 italic">Increase if Alpha can't hear you, decrease if there's too much background noise.</p>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-white/5">
                <button
                  onClick={() => {
                    setShowSettings(false);
                    if (isActive) {
                      stopAssistant();
                      addLog("RESTARTING WITH NEW CONFIG...");
                      setTimeout(startAssistant, 1000);
                    }
                  }}
                  className={cn("w-full border-2 text-black font-black py-4 rounded-xl text-[12px] tracking-[0.5em] uppercase transition-all hover:scale-[1.02] active:scale-[0.98]", tClass.bg, tClass.border, tClass.glow)}
                >
                  SAVE & APPLY CONFIG
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function HUDItem({ icon, label, value, color = "text-cyan-400" }: { icon: any, label: string, value: string, color?: string }) {
  return (
    <motion.div 
      whileHover={{ y: -2 }}
      className="flex items-center gap-2 md:gap-4 bg-white/5 border border-white/10 p-2 md:p-3 px-3 md:px-5 rounded-lg md:rounded-xl backdrop-blur-md hover:bg-white/10 transition-all group"
    >
      <div className={cn(color, "opacity-60 group-hover:opacity-100 transition-opacity scale-75 md:scale-100")}>{icon}</div>
      <div className="flex flex-col">
        <span className="text-[6px] md:text-[7px] opacity-40 font-black tracking-widest uppercase mb-0.5">{label}</span>
        <span className={cn("text-[9px] md:text-[11px] font-bold tracking-wider", color)}>{value}</span>
      </div>
    </motion.div>
  );
}
