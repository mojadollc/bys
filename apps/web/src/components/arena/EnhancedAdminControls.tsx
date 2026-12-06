'use client';

import { useState, useEffect } from 'react';
import { 
  Play, Pause, RotateCcw, Volume2, VolumeX, Settings, 
  Zap, Target, Sparkles, Clock, Eye, EyeOff,
  Save, Loader2, CheckCircle2, AlertCircle
} from 'lucide-react';

interface WheelSettings {
  speed: number;          // 1-8 rev/s
  acceleration: number;   // 1-5 (slow to fast)
  deceleration: number;   // 1-5 (gentle to abrupt)
  soundVolume: number;    // 0-100%
  tickSound: boolean;     // Enable tick sounds
  motorSound: boolean;    // Enable motor hum
  celebrationSound: boolean; // Enable celebration sounds
  confettiIntensity: number; // 1-5
  confettiColors: string[];  // Custom colors
  scrambleDuration: number;  // 10-120 seconds
  mysteryBlinkSpeed: number; // 1-5 (slow to fast)
  revealDelay: number;    // 1-10 seconds before reveal
}

const DEFAULT_SETTINGS: WheelSettings = {
  speed: 4,
  acceleration: 3,
  deceleration: 3,
  soundVolume: 80,
  tickSound: true,
  motorSound: true,
  celebrationSound: true,
  confettiIntensity: 3,
  confettiColors: ['#F0AE02', '#E6603A', '#FF2878', '#3997FF', '#8338EC', '#FFBE0B'],
  scrambleDuration: 30,
  mysteryBlinkSpeed: 3,
  revealDelay: 3,
};

interface EnhancedAdminControlsProps {
  eventId: string;
  isLive: boolean;
  scrambleActive: boolean;
  scrambleRemaining: number;
  currentPrizeLabel: string;
  onStartScramble: (duration: number, settings: WheelSettings) => Promise<void>;
  onRevealWinner: () => Promise<void>;
  onResetDraw: () => Promise<void>;
  onSaveSettings: (settings: WheelSettings) => Promise<void>;
  onLoadSettings: () => Promise<WheelSettings | null>;
}

export default function EnhancedAdminControls({
  eventId,
  isLive,
  scrambleActive,
  scrambleRemaining,
  currentPrizeLabel,
  onStartScramble,
  onRevealWinner,
  onResetDraw,
  onSaveSettings,
  onLoadSettings,
}: EnhancedAdminControlsProps) {
  const [settings, setSettings] = useState<WheelSettings>(DEFAULT_SETTINGS);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  // Load saved settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const saved = await onLoadSettings();
        if (saved) {
          setSettings(saved);
        }
      } catch (error) {
        console.error('Failed to load settings:', error);
      }
    };
    loadSettings();
  }, [onLoadSettings]);

  const handleSaveSettings = async () => {
    setLoading(true);
    try {
      await onSaveSettings(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartScramble = async () => {
    setLoading(true);
    try {
      await onStartScramble(settings.scrambleDuration, settings);
    } catch (error) {
      console.error('Failed to start scramble:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!confirm('Reset the draw? This clears all picks and scramble data. Only allowed before any winner is revealed.')) return;
    setLoading(true);
    try {
      await onResetDraw();
    } catch (error) {
      console.error('Failed to reset draw:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = <K extends keyof WheelSettings>(key: K, value: WheelSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const addColor = (color: string) => {
    if (settings.confettiColors.length < 10) {
      updateSetting('confettiColors', [...settings.confettiColors, color]);
    }
  };

  const removeColor = (index: number) => {
    updateSetting('confettiColors', settings.confettiColors.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      {/* Settings Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-indigo-400" />
          <h3 className="text-lg font-bold text-white">Wheel Control Panel</h3>
        </div>
        <button
          onClick={() => setIsEditing(!isEditing)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/15 transition-colors"
        >
          {isEditing ? 'Close Editor' : 'Edit Settings'}
        </button>
      </div>

      {/* Settings Editor */}
      {isEditing && (
        <div className="bg-gray-800/50 border border-gray-700 rounded-2xl p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Wheel Physics */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" /> Wheel Physics
              </h4>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Speed: {settings.speed} rev/s</label>
                  <input
                    type="range"
                    min="1"
                    max="8"
                    step="0.5"
                    value={settings.speed}
                    onChange={(e) => updateSetting('speed', parseFloat(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-amber-500"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Slow</span>
                    <span>Fast</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1">Acceleration: {settings.acceleration}/5</label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={settings.acceleration}
                    onChange={(e) => updateSetting('acceleration', parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1">Deceleration: {settings.deceleration}/5</label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={settings.deceleration}
                    onChange={(e) => updateSetting('deceleration', parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-purple-500"
                  />
                </div>
              </div>
            </div>

            {/* Sound Settings */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-emerald-400" /> Sound Settings
              </h4>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Volume: {settings.soundVolume}%</label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={settings.soundVolume}
                    onChange={(e) => updateSetting('soundVolume', parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-emerald-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm text-gray-300">
                    <input
                      type="checkbox"
                      checked={settings.tickSound}
                      onChange={(e) => updateSetting('tickSound', e.target.checked)}
                      className="rounded border-gray-600 bg-gray-700"
                    />
                    Tick Sounds
                  </label>
                  
                  <label className="flex items-center gap-2 text-sm text-gray-300">
                    <input
                      type="checkbox"
                      checked={settings.motorSound}
                      onChange={(e) => updateSetting('motorSound', e.target.checked)}
                      className="rounded border-gray-600 bg-gray-700"
                    />
                    Motor Hum
                  </label>
                  
                  <label className="flex items-center gap-2 text-sm text-gray-300">
                    <input
                      type="checkbox"
                      checked={settings.celebrationSound}
                      onChange={(e) => updateSetting('celebrationSound', e.target.checked)}
                      className="rounded border-gray-600 bg-gray-700"
                    />
                    Celebration Sounds
                  </label>
                </div>
              </div>
            </div>

            {/* Visual Effects */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-pink-400" /> Visual Effects
              </h4>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Confetti Intensity: {settings.confettiIntensity}/5</label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={settings.confettiIntensity}
                    onChange={(e) => updateSetting('confettiIntensity', parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-pink-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1">Mystery Blink Speed: {settings.mysteryBlinkSpeed}/5</label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={settings.mysteryBlinkSpeed}
                    onChange={(e) => updateSetting('mysteryBlinkSpeed', parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1">Reveal Delay: {settings.revealDelay}s</label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={settings.revealDelay}
                    onChange={(e) => updateSetting('revealDelay', parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-violet-500"
                  />
                </div>
              </div>
            </div>

            {/* Confetti Colors */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Target className="w-4 h-4 text-red-400" /> Confetti Colors
              </h4>
              
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {settings.confettiColors.map((color, index) => (
                    <div key={index} className="relative group">
                      <div
                        className="w-8 h-8 rounded-lg border border-gray-600"
                        style={{ backgroundColor: color }}
                      />
                      <button
                        onClick={() => removeColor(index)}
                        className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                
                <div className="flex gap-2">
                  <input
                    type="color"
                    value="#FF0000"
                    onChange={(e) => addColor(e.target.value)}
                    className="w-10 h-10 cursor-pointer"
                  />
                  <button
                    onClick={() => updateSetting('confettiColors', DEFAULT_SETTINGS.confettiColors)}
                    className="px-3 py-2 text-xs bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 transition-colors"
                  >
                    Reset Colors
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Scramble Duration */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-400" /> Scramble Duration
            </h4>
            
            <div className="grid grid-cols-4 gap-2">
              {[10, 20, 30, 45, 60, 90, 120].map((duration) => (
                <button
                  key={duration}
                  onClick={() => updateSetting('scrambleDuration', duration)}
                  className={`py-3 rounded-lg text-sm font-bold border transition-all ${
                    settings.scrambleDuration === duration
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  {duration}s
                </button>
              ))}
            </div>
          </div>

          {/* Save/Load Controls */}
          <div className="flex gap-3 pt-4 border-t border-gray-700">
            <button
              onClick={() => setSettings(DEFAULT_SETTINGS)}
              className="flex-1 py-3 rounded-xl text-sm font-semibold text-gray-400 bg-gray-700 hover:bg-gray-600 transition-colors"
            >
              Reset to Defaults
            </button>
            
            <button
              onClick={handleSaveSettings}
              disabled={loading}
              className="flex-1 py-3 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : saved ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {saved ? 'Saved!' : 'Save Settings'}
            </button>
          </div>
        </div>
      )}

      {/* Live Controls */}
      {isLive && !isEditing && (
        <div className="space-y-4">
          {/* Current Prize Status */}
          <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                <div>
                  <p className="text-sm font-bold text-white">Now Drawing</p>
                  <p className="text-indigo-300 text-sm">{currentPrizeLabel}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400">Scramble Duration</p>
                <p className="text-white font-bold">{settings.scrambleDuration}s</p>
              </div>
            </div>
          </div>

          {/* Main Control Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleStartScramble}
              disabled={loading || scrambleActive}
              className="py-4 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : scrambleActive ? (
                <>
                  <Pause className="w-5 h-5" />
                  Spinning... {scrambleRemaining.toFixed(1)}s
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  Spin Wheel
                </>
              )}
            </button>

            <button
              onClick={onRevealWinner}
              disabled={loading}
              className="py-4 rounded-xl text-sm font-bold text-white bg-amber-600 hover:bg-amber-500 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Eye className="w-5 h-5" />
              Reveal Winner
            </button>
          </div>

          {/* Additional Controls */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setPreviewMode(!previewMode)}
              className="py-3 rounded-lg text-xs font-semibold text-gray-300 bg-gray-800 hover:bg-gray-700 transition-colors flex items-center justify-center gap-1"
            >
              {previewMode ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              {previewMode ? 'Hide Preview' : 'Preview'}
            </button>
            
            <button
              onClick={handleReset}
              disabled={loading}
              className="py-3 rounded-lg text-xs font-semibold text-red-300 bg-red-500/10 hover:bg-red-500/15 transition-colors flex items-center justify-center gap-1 disabled:opacity-50"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
            
            <button
              onClick={() => setIsEditing(true)}
              className="py-3 rounded-lg text-xs font-semibold text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/15 transition-colors flex items-center justify-center gap-1"
            >
              <Settings className="w-3 h-3" />
              Settings
            </button>
          </div>

          {/* Settings Summary */}
          <div className="bg-gray-800/30 border border-gray-700 rounded-xl p-3">
            <p className="text-xs text-gray-400 mb-2">Active Settings</p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="text-center">
                <p className="text-gray-500">Speed</p>
                <p className="text-white font-bold">{settings.speed} rev/s</p>
              </div>
              <div className="text-center">
                <p className="text-gray-500">Volume</p>
                <p className="text-white font-bold">{settings.soundVolume}%</p>
              </div>
              <div className="text-center">
                <p className="text-gray-500">Confetti</p>
                <p className="text-white font-bold">{settings.confettiIntensity}/5</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preview Mode Notice */}
      {previewMode && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400" />
            <p className="text-sm text-amber-300">Preview Mode Active</p>
          </div>
          <p className="text-xs text-amber-400/70 mt-1">
            Changes are visible in preview only. Click "Save Settings" to apply to live draw.
          </p>
        </div>
      )}
    </div>
  );
}