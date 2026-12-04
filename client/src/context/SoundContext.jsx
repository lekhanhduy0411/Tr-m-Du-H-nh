import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { noirAudio, normalizeSoundType } from '../utils/noirAudio';
import {
  setTactileAudioEnabled,
  setTactileAudioVolume,
  stopAllTactileAudio,
  unlockTactileAudio,
} from '../utils/tactileAudio';

const SoundContext = createContext(null);

// Global Noir Heritage Sound Context — ALWAYS OFF by default to honor silence until user opts in.
export function SoundProvider({ children }) {
  const [enabled, setEnabled] = useState(false);
  const [activeType, setActiveType] = useState('heritage');
  const [volume, setVolumeState] = useState(0.52);

  useEffect(() => {
    setTactileAudioEnabled(enabled);
  }, [enabled]);

  useEffect(() => {
    setTactileAudioVolume(volume);
  }, [volume]);

  const playRegionalSoundscape = useCallback(async (rawType) => {
    const normalized = normalizeSoundType(rawType);
    setActiveType(normalized);
    setEnabled(true);
    setTactileAudioEnabled(true);
    unlockTactileAudio();
    await noirAudio.playRegional(normalized);
  }, []);

  const stopSoundscape = useCallback(() => {
    setEnabled(false);
    setTactileAudioEnabled(false);
    stopAllTactileAudio();
    noirAudio.stopAll();
  }, []);

  const toggleSound = useCallback(
    async (preferredType) => {
      if (enabled) {
        stopSoundscape();
      } else {
        await playRegionalSoundscape(preferredType || activeType);
      }
    },
    [enabled, activeType, playRegionalSoundscape, stopSoundscape]
  );

  const setVolume = useCallback((v) => {
    setVolumeState(v);
    noirAudio.setVolume(v);
  }, []);

  const playMicroSfx = useCallback((sfxType) => {
    noirAudio.playMicroSfx(sfxType);
  }, []);

  const getAnalyser = useCallback(() => noirAudio.getAnalyser(), []);

  return (
    <SoundContext.Provider
      value={{
        enabled,
        activeType,
        volume,
        setVolume,
        toggleSound,
        playRegionalSoundscape,
        stopSoundscape,
        playMicroSfx,
        getAnalyser,
      }}
    >
      {children}
    </SoundContext.Provider>
  );
}

export function useSound() {
  const ctx = useContext(SoundContext);
  if (!ctx) throw new Error('useSound phải được sử dụng bên trong SoundProvider');
  return ctx;
}
