import React from 'react';
import { useSystemAudio } from '@/hooks/use-system-audio';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mic, StopCircle, FileAudio } from 'lucide-react';

export function AudioRecorder() {
  const {
    isRecording,
    audioData,
    transcription,
    error,
    startRecording,
    stopRecording,
    transcribeAudio,
  } = useSystemAudio();

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>System Audio Recorder</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-center gap-4">
          {!isRecording ? (
            <Button
              onClick={startRecording}
              className="flex items-center gap-2"
              variant="default"
            >
              <Mic className="h-4 w-4" />
              Start Recording
            </Button>
          ) : (
            <Button
              onClick={stopRecording}
              className="flex items-center gap-2"
              variant="destructive"
            >
              <StopCircle className="h-4 w-4" />
              Stop Recording
            </Button>
          )}
          
          {audioData && !isRecording && (
            <Button
              onClick={transcribeAudio}
              className="flex items-center gap-2"
              variant="outline"
            >
              <FileAudio className="h-4 w-4" />
              Transcribe
            </Button>
          )}
        </div>

        {error && (
          <div className="text-sm text-red-500 mt-2">{error}</div>
        )}

        {transcription && (
          <div className="mt-4">
            <h3 className="text-sm font-medium mb-2">Transcription:</h3>
            <div className="p-3 bg-muted rounded-md text-sm">
              {transcription}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
