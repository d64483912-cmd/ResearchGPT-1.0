import { FC, Fragment, useEffect } from 'react';
import { useGlobalAudioPlayer } from 'react-use-audio-player';

import { useMessagingStore, usePrevious, useServices } from '@/lib/hooks';
import { isSafari } from '@/lib/utils';

type VoiceReaderProps = {
  configId: string;
};

const SILENT_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export const VoiceReader: FC<VoiceReaderProps> = ({ configId }) => {
  const { load, pause, play } = useGlobalAudioPlayer();
  const { networkService } = useServices();
  const { speechEnabled, lastVoiceText, isRecordingAudio } = useMessagingStore();

  const prevLastVoiceText = usePrevious(lastVoiceText);
  const prevSpeechEnabled = usePrevious(speechEnabled);

  useEffect(() => {
    const lastVoiceTextChanged = lastVoiceText !== prevLastVoiceText;
    const speechEnabledBecameTrue = speechEnabled && !prevSpeechEnabled;

    console.log('lastVoiceText', lastVoiceText);

    if (
      lastVoiceText &&
      speechEnabled &&
      !isRecordingAudio &&
      (lastVoiceTextChanged || speechEnabledBecameTrue)
    ) {
      load(`${networkService.getBaseUrl()}/audio?text=${encodeURIComponent(lastVoiceText)}`, {
        autoplay: true,
        html5: !isSafari(),
        format: 'mp3',
      });
    }
  }, [
    lastVoiceText,
    prevLastVoiceText,
    speechEnabled,
    prevSpeechEnabled,
    isRecordingAudio,
    load,
    play,
  ]);

  useEffect(() => {
    if (!speechEnabled && prevSpeechEnabled) {
      load(SILENT_WAV, {
        format: 'wav',
      });
      pause();
    }
  }, [speechEnabled, prevSpeechEnabled, load, pause]);

  useEffect(() => {
    if (isRecordingAudio) {
      pause();
    }
  }, [isRecordingAudio, pause]);

  return <Fragment />;
};
