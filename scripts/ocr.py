#!/usr/bin/env python3
\"\"\"
OCR using PaddleOCR.
Usage: python ocr.py <video_path> [--lang LANG] [--output-dir DIR] [--interval SECONDS]
\"\"\"

import os
import argparse
import sys
import json
import cv2

def ocr_video(video_path, lang='en', output_dir='ocr', interval=1.0):
    \"\"\"Extract text from video frames using PaddleOCR.\"\"\"
    if not os.path.exists(video_path):
        print(f'Error: Video file not found: {video_path}')
        return None
    
    os.makedirs(output_dir, exist_ok=True)
    
    try:
        from paddleocr import PaddleOCR
    except ImportError:
        print('Error: paddleocr not installed. Run: pip install paddleocr')
        return None
    
    # Initialize PaddleOCR (new API)
    print(f'Initializing PaddleOCR (lang={lang})...')
    ocr = PaddleOCR(lang=lang, use_textline_orientation=True)
    
    # Open video
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f'Error: Could not open video: {video_path}')
        return None
    
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    duration = total_frames / fps if fps > 0 else 0
    
    print(f'Video: {video_path}')
    print(f'FPS: {fps:.2f}, Frames: {total_frames}, Duration: {duration:.2f}s')
    print(f'Processing every {interval}s...')
    
    frame_interval = int(fps * interval)
    if frame_interval < 1:
        frame_interval = 1
    
    results = []
    frame_count = 0
    processed = 0
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        if frame_count % frame_interval == 0:
            timestamp = frame_count / fps
            
            # Run OCR
            result = ocr.ocr(frame)
            
            frame_results = []
            if result and result[0]:
                for line in result[0]:
                    bbox, (text, confidence) = line
                    frame_results.append({
                        'text': text,
                        'confidence': float(confidence),
                        'bbox': [[float(p[0]), float(p[1])] for p in bbox]
                    })
            
            if frame_results:
                results.append({
                    'frame': frame_count,
                    'timestamp': timestamp,
                    'detections': frame_results
                })
                print(f'  Frame {frame_count} ({timestamp:.2f}s): {len(frame_results)} text regions')
            
            processed += 1
        
        frame_count += 1
    
    cap.release()
    
    # Prepare output
    output = {
        'video_path': video_path,
        'language': lang,
        'fps': fps,
        'total_frames': total_frames,
        'duration': duration,
        'interval': interval,
        'frames_processed': processed,
        'total_detections': sum(len(r['detections']) for r in results),
        'results': results
    }
    
    # Save JSON
    json_path = os.path.join(output_dir, 'ocr_results.json')
    with open(json_path, 'w', encoding='utf-8') as f:
        json.dump(output, f, indent=2, ensure_ascii=False)
    
    # Save plain text (all detected text)
    txt_path = os.path.join(output_dir, 'ocr_text.txt')
    with open(txt_path, 'w', encoding='utf-8') as f:
        for r in results:
            f.write(f'[{r[\"timestamp\"]:.2f}s] ')
            f.write(' | '.join(d['text'] for d in r['detections']))
            f.write('\\n')
    
    print(f'\\nOCR complete!')
    print(f'Frames processed: {processed}')
    print(f'Total detections: {output[\"total_detections\"]}')
    print(f'Results saved to {output_dir}/')
    
    return output

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='OCR video frames using PaddleOCR')
    parser.add_argument('video_path', help='Path to video file')
    parser.add_argument('--lang', default='en', help='Language code (en, ch, korean, japan, etc.)')
    parser.add_argument('--output-dir', default='ocr', help='Output directory')
    parser.add_argument('--interval', type=float, default=1.0, help='Frame interval in seconds')
    
    args = parser.parse_args()
    ocr_video(args.video_path, args.lang, args.output_dir, args.interval)
