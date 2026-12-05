#!/usr/bin/env python3
\"\"\"
Speech-to-text transcription using Faster-Whisper.
Usage: python transcribe.py <video_path> [--model MODEL] [--language LANG] [--output-dir DIR] [--format FORMAT]
\"\"\"

import os
import argparse
import sys
import json
import torch

def transcribe(video_path, model_size='base', language=None, output_dir='transcription', format='json'):
    \"\"\"Transcribe audio from video using Faster-Whisper.\"\"\"
    if not os.path.exists(video_path):
        print(f'Error: Video file not found: {video_path}')
        return None
    
    os.makedirs(output_dir, exist_ok=True)
    
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        print('Error: faster-whisper not installed. Run: pip install faster-whisper')
        return None
    
    # Determine device
    device = 'cuda' if torch.cuda.is_available() else 'cpu'
    compute_type = 'float16' if device == 'cuda' else 'int8'
    
    print(f'Loading model: {model_size} on {device} ({compute_type})')
    
    # Load model
    model = WhisperModel(model_size, device=device, compute_type=compute_type)
    
    print(f'Transcribing: {video_path}')
    print(f'Language: {language or \"auto-detect\"}')
    
    # Transcribe
    segments, info = model.transcribe(
        video_path,
        language=language,
        beam_size=5,
        vad_filter=True,
        vad_parameters=dict(min_silence_duration_ms=500)
    )
    
    # Collect segments
    transcription = []
    full_text = []
    
    for segment in segments:
        seg_data = {
            'id': segment.id,
            'start': segment.start,
            'end': segment.end,
            'text': segment.text.strip(),
            'words': []
        }
        
        # Add word-level timestamps if available
        if segment.words:
            for word in segment.words:
                seg_data['words'].append({
                    'start': word.start,
                    'end': word.end,
                    'word': word.word,
                    'probability': word.probability
                })
        
        transcription.append(seg_data)
        full_text.append(segment.text.strip())
    
    # Prepare output
    result = {
        'video_path': video_path,
        'model': model_size,
        'language': info.language,
        'language_probability': info.language_probability,
        'duration': info.duration,
        'full_text': ' '.join(full_text),
        'segments': transcription
    }
    
    # Save JSON
    json_path = os.path.join(output_dir, 'transcription.json')
    with open(json_path, 'w', encoding='utf-8') as f:
        json.dump(result, f, indent=2, ensure_ascii=False)
    
    # Save SRT
    srt_path = os.path.join(output_dir, 'transcription.srt')
    with open(srt_path, 'w', encoding='utf-8') as f:
        for i, seg in enumerate(transcription, 1):
            f.write(f'{i}\\n')
            f.write(f'{format_time(seg[\"start\"])} --> {format_time(seg[\"end\"])}\\n')
            f.write(f'{seg[\"text\"]}\\n\\n')
    
    # Save VTT
    vtt_path = os.path.join(output_dir, 'transcription.vtt')
    with open(vtt_path, 'w', encoding='utf-8') as f:
        f.write('WEBVTT\\n\\n')
        for seg in transcription:
            f.write(f'{format_time_vtt(seg[\"start\"])} --> {format_time_vtt(seg[\"end\"])}\\n')
            f.write(f'{seg[\"text\"]}\\n\\n')
    
    # Save plain text
    txt_path = os.path.join(output_dir, 'transcription.txt')
    with open(txt_path, 'w', encoding='utf-8') as f:
        f.write(result['full_text'])
    
    print(f'\\nTranscription complete!')
    print(f'Language: {info.language} (probability: {info.language_probability:.2f})')
    print(f'Duration: {info.duration:.2f}s')
    print(f'Segments: {len(transcription)}')
    print(f'Results saved to {output_dir}/')
    
    return result

def format_time(seconds):
    \"\"\"Format seconds as SRT time (HH:MM:SS,mmm).\"\"\"
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int((seconds - int(seconds)) * 1000)
    return f'{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}'

def format_time_vtt(seconds):
    \"\"\"Format seconds as VTT time (HH:MM:SS.mmm).\"\"\"
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int((seconds - int(seconds)) * 1000)
    return f'{hours:02d}:{minutes:02d}:{secs:02d}.{millis:03d}'

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Transcribe video/audio using Faster-Whisper')
    parser.add_argument('video_path', help='Path to video/audio file')
    parser.add_argument('--model', default='base', choices=['tiny', 'base', 'small', 'medium', 'large-v3'], help='Whisper model size')
    parser.add_argument('--language', help='Language code (e.g., en, id, ja). Auto-detect if not specified.')
    parser.add_argument('--output-dir', default='transcription', help='Output directory')
    parser.add_argument('--format', default='json', choices=['json', 'srt', 'vtt', 'txt', 'all'], help='Output format')
    
    args = parser.parse_args()
    transcribe(args.video_path, args.model, args.language, args.output_dir, args.format)
