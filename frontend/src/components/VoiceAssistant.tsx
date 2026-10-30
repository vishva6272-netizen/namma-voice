import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Sparkles, AlertCircle, HelpCircle, ArrowRight, Check } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';

interface VoiceAssistantProps {
  onFilterPotholes?: () => void;
  onFilterDamagedRoads?: () => void;
  onFilterUnresolved?: () => void;
  onOpenMap?: () => void;
  onLocateMe?: () => void;
  onReadSelectedReport?: () => void;
  selectedReportTitle?: string;
}

export const VoiceAssistant: React.FC<VoiceAssistantProps> = ({
  onFilterPotholes,
  onFilterDamagedRoads,
  onFilterUnresolved,
  onOpenMap,
  onLocateMe,
  onReadSelectedReport,
  selectedReportTitle,
}) => {
  const { language, t } = useLanguage();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [isSupported, setIsSupported] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setIsSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      // Set recognition language based on app language
      recognition.lang = language === 'ta' ? 'ta-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';

      recognition.onstart = () => {
        setIsListening(true);
        setFeedbackMessage(t('voiceListening'));
      };

      recognition.onresult = (event: any) => {
        const spoken = event.results[0][0].transcript;
        setTranscript(spoken);
        handleCommandExecution(spoken);
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        if (event.error === 'no-speech') {
          setFeedbackMessage('No voice detected. Please try tapping the command buttons below.');
        } else if (event.error === 'not-allowed') {
          setFeedbackMessage('Microphone permission was denied. Please allow microphone in browser settings.');
        } else {
          setFeedbackMessage(`Voice error: ${event.error}. Please select actions directly.`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } catch (e) {
      setIsSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [language]);

  // Read spoken confirmation in selected language
  const speakResponse = (text: string) => {
    if (isMuted || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'ta' ? 'ta-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  // Recognize and match command intent
  const handleCommandExecution = (rawSpoken: string) => {
    const text = rawSpoken.toLowerCase().trim();

    // 1. Potholes filter
    if (
      text.includes('பள்ளம்') ||
      text.includes('குழி') ||
      text.includes('pothole') ||
      text.includes('गड्ढा') ||
      text.includes('गड्ढे')
    ) {
      const msg = language === 'ta'
        ? 'அருகில் உள்ள சாலைக் குழிகள் காட்டப்படுகின்றன.'
        : language === 'hi'
        ? 'निकटवर्ती सड़क के गड्ढे दिखाए जा रहे हैं।'
        : 'Displaying nearby road potholes on the map.';
      setFeedbackMessage(msg);
      speakResponse(msg);
      if (onFilterPotholes) onFilterPotholes();
      return;
    }

    // 2. Damaged roads in area
    if (
      text.includes('சேதமடைந்த') ||
      text.includes('damaged') ||
      text.includes('road') ||
      text.includes('சாலை') ||
      text.includes('क्षतिग्रस्त')
    ) {
      const msg = language === 'ta'
        ? 'இந்தப் பகுதியில் சேதமடைந்த அனைத்து சாலைகளும் காட்டப்படுகின்றன.'
        : language === 'hi'
        ? 'इस क्षेत्र की सभी क्षतिग्रस्त सड़कें दिखाई जा रही हैं।'
        : 'Showing all recorded damaged roads in this area.';
      setFeedbackMessage(msg);
      speakResponse(msg);
      if (onFilterDamagedRoads) onFilterDamagedRoads();
      return;
    }

    // 3. Unresolved reports
    if (
      text.includes('சரிசெய்யப்படாத') ||
      text.includes('தீர்வு') ||
      text.includes('unresolved') ||
      text.includes('pending') ||
      text.includes('अनसुलझी')
    ) {
      const msg = language === 'ta'
        ? 'சரிசெய்யப்படாத நிலுவைப் புகார்கள் காட்டப்படுகின்றன.'
        : language === 'hi'
        ? 'अनसुलझी रिपोर्टें दिखाई जा रही हैं।'
        : 'Filtering active and unresolved road damage reports.';
      setFeedbackMessage(msg);
      speakResponse(msg);
      if (onFilterUnresolved) onFilterUnresolved();
      return;
    }

    // 4. Open map
    if (
      text.includes('வரைபடம்') ||
      text.includes('திற') ||
      text.includes('map') ||
      text.includes('नक्शा')
    ) {
      const msg = language === 'ta' ? 'வரைபடம் திறக்கப்படுகிறது.' : language === 'hi' ? 'मानचित्र खोला जा रहा है।' : 'Opening the GIS road map.';
      setFeedbackMessage(msg);
      speakResponse(msg);
      if (onOpenMap) onOpenMap();
      return;
    }

    // 5. Show my location
    if (
      text.includes('இடம்') ||
      text.includes('location') ||
      text.includes('ಸ್ಥಳ') ||
      text.includes('स्थान')
    ) {
      const msg = language === 'ta' ? 'உங்கள் தற்போதைய இடம் கண்டறியப்படுகிறது.' : language === 'hi' ? 'आपका स्थान खोजा जा रहा है।' : 'Detecting your current location.';
      setFeedbackMessage(msg);
      speakResponse(msg);
      if (onLocateMe) onLocateMe();
      return;
    }

    // 6. Read details of selected report
    if (
      text.includes('விவரம்') ||
      text.includes('சொல்') ||
      text.includes('detail') ||
      text.includes('read') ||
      text.includes('विवरण')
    ) {
      if (onReadSelectedReport) {
        onReadSelectedReport();
      } else {
        const msg = language === 'ta' ? 'தயவுசெய்து முதலில் வரைபடத்தில் ஒரு புகாரை தேர்வு செய்யவும்.' : 'Please select a report marker first to hear its details.';
        setFeedbackMessage(msg);
        speakResponse(msg);
      }
      return;
    }

    // Unknown command fallback
    const fallbackMsg = language === 'ta'
      ? `"${rawSpoken}" புரிந்துகொள்ள முடியவில்லை. கீழே உள்ள பரிந்துரை பொத்தான்களை அழுத்தவும்.`
      : `Could not match command "${rawSpoken}". Please tap one of the suggested voice actions below.`;
    setFeedbackMessage(fallbackMsg);
    speakResponse(fallbackMsg);
  };

  const toggleListening = () => {
    if (!isSupported) {
      alert(t('voiceUnsupportedBrowser'));
      return;
    }

    if (isListening) {
      if (recognitionRef.current) recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setTranscript('');
      setFeedbackMessage(t('voiceListening'));
      try {
        if (recognitionRef.current) {
          recognitionRef.current.lang = language === 'ta' ? 'ta-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
          recognitionRef.current.start();
        }
      } catch (err) {
        console.error('Speech recognition error:', err);
      }
    }
  };

  return (
    <div className="bg-gradient-to-r from-forest/10 via-white to-teal/10 rounded-2xl border-2 border-forest/20 p-5 shadow-md space-y-4">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-bordercol/60 pb-3">
        <div className="flex items-center space-x-3">
          <div className="relative">
            {/* Large Accessible Microphone Button */}
            <button
              type="button"
              onClick={toggleListening}
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-md focus:outline-none focus:ring-4 focus:ring-forest/30 ${
                isListening
                  ? 'bg-red-600 text-white animate-pulse scale-105 ring-4 ring-red-300'
                  : 'bg-forest text-white hover:bg-forest-light hover:scale-105'
              }`}
              title={isListening ? 'Tap to stop listening' : 'Tap to speak voice command'}
              aria-label={isListening ? 'Stop voice recognition' : 'Start voice recognition'}
            >
              {isListening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
            </button>
            {isListening && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500"></span>
              </span>
            )}
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase tracking-wider text-forest">
                {language === 'ta' ? 'குரல் வழிகாட்டி (Voice Assistance)' : 'Accessible Voice Guidance'}
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-forest/10 text-forest">
                {language === 'ta' ? 'தமிழ்' : language === 'hi' ? 'हिन्दी' : 'English'}
              </span>
            </div>
            <h3 className="text-base font-extrabold text-navy tracking-tight mt-0.5">
              {isListening ? t('voiceListening') : t('voiceSpeakInstructions')}
            </h3>
          </div>
        </div>

        {/* Audio Mute and Main Tamil Map CTA Button */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 rounded-lg border border-bordercol hover:bg-slate-50 text-navy transition-colors"
            title={isMuted ? 'Unmute speech output' : 'Mute speech output'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-muted" /> : <Volume2 className="w-4 h-4 text-forest" />}
          </button>

          {/* Exact Required Tamil Map Button: “அருகிலுள்ள சாலைப் பாதிப்புகளைப் பார்க்கவும்” */}
          <button
            type="button"
            onClick={onFilterDamagedRoads || onOpenMap}
            className="px-4 py-2 rounded-xl bg-forest hover:bg-forest-light text-white text-xs font-bold shadow-sm transition-all flex items-center space-x-1.5"
          >
            <span>{t('voiceMapButton')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Transcript and Feedback banner */}
      {(transcript || feedbackMessage) && (
        <div className="p-3 rounded-xl bg-white border border-forest/30 shadow-xs flex items-start space-x-3 text-xs animate-fade-in">
          <Sparkles className="w-4 h-4 text-teal flex-shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            {transcript && (
              <p className="font-semibold text-navy">
                "{transcript}"
              </p>
            )}
            {feedbackMessage && (
              <p className="text-forest font-medium">
                {feedbackMessage}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Touch / Text Alternatives: Quick Command Action Buttons */}
      <div className="space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted block">
          {t('voiceSupportedCommands')} (Tap or Speak):
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              handleCommandExecution(t('voiceCmdPotholes'));
            }}
            className="px-3 py-1.5 rounded-lg border border-bordercol bg-white text-navy hover:border-forest hover:text-forest text-xs font-semibold shadow-2xs transition-all flex items-center space-x-1"
          >
            <span>• {t('voiceCmdPotholes')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              handleCommandExecution(t('voiceCmdDamaged'));
            }}
            className="px-3 py-1.5 rounded-lg border border-bordercol bg-white text-navy hover:border-forest hover:text-forest text-xs font-semibold shadow-2xs transition-all flex items-center space-x-1"
          >
            <span>• {t('voiceCmdDamaged')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              handleCommandExecution(t('voiceCmdUnresolved'));
            }}
            className="px-3 py-1.5 rounded-lg border border-bordercol bg-white text-navy hover:border-forest hover:text-forest text-xs font-semibold shadow-2xs transition-all flex items-center space-x-1"
          >
            <span>• {t('voiceCmdUnresolved')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              handleCommandExecution(t('voiceCmdOpenMap'));
            }}
            className="px-3 py-1.5 rounded-lg border border-bordercol bg-white text-navy hover:border-forest hover:text-forest text-xs font-semibold shadow-2xs transition-all flex items-center space-x-1"
          >
            <span>• {t('voiceCmdOpenMap')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              handleCommandExecution(t('voiceCmdMyLocation'));
            }}
            className="px-3 py-1.5 rounded-lg border border-bordercol bg-white text-navy hover:border-forest hover:text-forest text-xs font-semibold shadow-2xs transition-all flex items-center space-x-1"
          >
            <span>• {t('voiceCmdMyLocation')}</span>
          </button>

          {selectedReportTitle && (
            <button
              type="button"
              onClick={() => {
                handleCommandExecution(t('voiceCmdReadDetails'));
              }}
              className="px-3 py-1.5 rounded-lg bg-teal text-white hover:bg-teal-dark text-xs font-semibold shadow-2xs transition-all flex items-center space-x-1"
            >
              <Volume2 className="w-3.5 h-3.5 mr-1" />
              <span>{t('voiceCmdReadDetails')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

