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
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<SystemAudioState>({
    isRecording: false,
    audioData: null,
    transcription: null,
    error: null,
  });

  const startRecording = useCallback(async () => {
    try {
      // Clear any previous errors and transcription
      setState(prev => ({ 
        ...prev, 
        error: null, 
        transcription: null 
      }));

      // Request system audio with clearer instructions
      toast({
        title: "Share System Audio",
        description: "Please select a tab and enable 'Share tab audio' in the dialog.",
        duration: 5000,
      });

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: "browser",
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
          autoGainControl: true,
        },
      });

      // Store stream reference for cleanup
      streamRef.current = stream;

      // Check if audio track is available
      const audioTrack = stream.getAudioTracks()[0];
      if (!audioTrack) {
        throw new Error('System audio sharing was not enabled. Please make sure to check "Share tab audio" when selecting a tab.');
      }

      // Create a new stream with only the audio track
      const audioStream = new MediaStream([audioTrack]);
      mediaRecorder.current = new MediaRecorder(audioStream);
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
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }
      };

      mediaRecorder.current.start(1000);
      setState(prev => ({ ...prev, isRecording: true, error: null }));

      toast({
        title: "Recording Started",
        description: "Recording system audio...",
      });
    } catch (error) {
      console.error('Error starting recording:', error);

      // Cleanup any partial setup
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }

      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          setState(prev => ({
            ...prev,
            error: 'Permission denied. Please allow system audio sharing and try again.'
          }));
          toast({
            variant: "destructive",
            title: "Permission Denied",
            description: "Please allow system audio sharing and try again.",
          });
        } else {
          setState(prev => ({
            ...prev,
            error: 'Failed to start recording. Please make sure you grant the necessary permissions.'
          }));
          toast({
            variant: "destructive",
            title: "Recording Error",
            description: error.message || "Failed to start recording.",
          });
        }
      }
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
      setState(prev => ({ ...prev, error: null }));
      const formData = new FormData();
      formData.append('audio', state.audioData);

      const response = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Transcription failed');
      }

      setState(prev => ({ ...prev, transcription: data.text }));

      toast({
        title: "Transcription Complete",
        description: "Audio has been successfully transcribed.",
      });
    } catch (error) {
      console.error('Transcription error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to transcribe audio';
      setState(prev => ({
        ...prev,
        error: errorMessage,
        transcription: null
      }));
      toast({
        variant: "destructive",
        title: "Transcription Error",
        description: errorMessage,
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