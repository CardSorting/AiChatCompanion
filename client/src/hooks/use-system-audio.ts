import { useState, useRef, useCallback } from 'react';
import { useToast } from './use-toast';

interface SystemAudioState {
  isRecording: boolean;
  audioData: Blob | null;
  transcription: string | null;
  error: string | null;
}

export function useSystemAudio() {
  const { toast } = useToast();
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);
  const [state, setState] = useState<SystemAudioState>({
    isRecording: false,
    audioData: null,
    transcription: null,
    error: null,
  });

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        },
        video: false
      });

      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];

      mediaRecorder.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.current.push(event.data);
        }
      };

      mediaRecorder.current.onstop = () => {
        const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
        setState(prev => ({
          ...prev,
          isRecording: false,
          audioData: audioBlob
        }));

        // Cleanup
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.current.start(1000);
      setState(prev => ({ ...prev, isRecording: true, error: null }));

      toast({
        title: "Recording Started",
        description: "Recording system audio...",
      });
    } catch (error) {
      console.error('Error starting recording:', error);
      setState(prev => ({
        ...prev,
        error: 'Failed to start recording. Please make sure you grant the necessary permissions.'
      }));
      toast({
        variant: "destructive",
        title: "Recording Error",
        description: "Failed to start recording. Please make sure you grant the necessary permissions.",
      });
    }
  }, [toast]);

  const stopRecording = useCallback(() => {
    if (mediaRecorder.current && state.isRecording) {
      mediaRecorder.current.stop();
      toast({
        title: "Recording Stopped",
        description: "Processing audio...",
      });
    }
  }, [state.isRecording, toast]);

  const transcribeAudio = useCallback(async () => {
    if (!state.audioData) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No audio data available to transcribe.",
      });
      return;
    }

    try {
      const formData = new FormData();
      formData.append('audio', state.audioData);

      const response = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Transcription failed');
      }

      const { text } = await response.json();
      setState(prev => ({ ...prev, transcription: text }));
      
      toast({
        title: "Transcription Complete",
        description: "Audio has been successfully transcribed.",
      });
    } catch (error) {
      console.error('Transcription error:', error);
      setState(prev => ({
        ...prev,
        error: 'Failed to transcribe audio.'
      }));
      toast({
        variant: "destructive",
        title: "Transcription Error",
        description: "Failed to transcribe audio. Please try again.",
      });
    }
  }, [state.audioData, toast]);

  return {
    ...state,
    startRecording,
    stopRecording,
    transcribeAudio,
  };
}
