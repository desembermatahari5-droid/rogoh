#!/usr/bin/env python3
"""
URL ingestion using yt-dlp.
Usage: python ingest.py <url> [--output-dir DIR] [--format FORMAT] [--extract-audio] [--audio-format FORMAT] [--subtitles] [--metadata]
"""

import os
import argparse
import sys
import json
import subprocess

def ingest_url(url, output_dir="downloads", format="best", extract_audio=False, audio_format="mp3", subtitles=False, metadata_only=False):
    """Download video/audio from URL using yt-dlp."""
    os.makedirs(output_dir, exist_ok=True)
    
    # Build yt-dlp command
    cmd = ["yt-dlp"]
    
    # Add JS runtime for YouTube
    cmd.extend(["--js-runtimes", "deno"])
    
    # Output template
    if extract_audio:
        cmd.extend(["-x", "--audio-format", audio_format])
        output_template = os.path.join(output_dir, "%(title)s.%(ext)s")
    else:
        if metadata_only:
            # For metadata, don't specify format
            pass
        else:
            cmd.extend(["-f", format])
        output_template = os.path.join(output_dir, "%(title)s.%(ext)s")
    
    if not metadata_only:
        cmd.extend(["-o", output_template])
    
    # Subtitles
    if subtitles:
        cmd.extend(["--write-subs", "--write-auto-subs", "--sub-lang", "en,en-US,en-GB,id"])
    
    # Metadata
    if metadata_only:
        cmd.extend(["--dump-json", "--no-download"])
    else:
        cmd.extend(["--write-info-json"])
    
    # Add URL
    cmd.append(url)
    
    print("Running: " + " ".join(cmd))
    
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
        
        if result.returncode != 0:
            print("Error: " + result.stderr)
            return None
        
        # Parse output
        output = {
            "url": url,
            "output_dir": output_dir,
            "format": format,
            "extract_audio": extract_audio,
            "audio_format": audio_format,
            "subtitles": subtitles,
            "stdout": result.stdout,
            "stderr": result.stderr
        }
        
        # If metadata only, parse JSON from stdout
        if metadata_only:
            try:
                info = json.loads(result.stdout.strip())
                output["metadata"] = info
                print("Title: " + info.get("title", "Unknown"))
                print("Duration: " + str(info.get("duration", "Unknown")) + "s")
                print("Uploader: " + info.get("uploader", "Unknown"))
                print("View count: " + str(info.get("view_count", "Unknown")))
            except json.JSONDecodeError:
                pass
        else:
            # Find downloaded files
            files = []
            for f in os.listdir(output_dir):
                if f.endswith((".mp4", ".mkv", ".webm", ".mp3", ".m4a", ".wav", ".json", ".vtt", ".srt")):
                    files.append(os.path.join(output_dir, f))
            output["files"] = files
            print("Downloaded files: " + str(files))
        
        # Save result
        result_path = os.path.join(output_dir, "ingest_result.json")
        with open(result_path, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2, ensure_ascii=False)
        
        print("Result saved to " + result_path)
        return output
        
    except subprocess.TimeoutExpired:
        print("Error: Download timed out (5 minutes)")
        return None
    except Exception as e:
        print("Error: " + str(e))
        return None

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Download video/audio from URL using yt-dlp")
    parser.add_argument("url", help="Video URL (YouTube, Twitter, etc.)")
    parser.add_argument("--output-dir", default="downloads", help="Output directory")
    parser.add_argument("--format", default="best", help="Video format (best, worst, 720p, etc.)")
    parser.add_argument("--extract-audio", action="store_true", help="Extract audio only")
    parser.add_argument("--audio-format", default="mp3", choices=["mp3", "m4a", "wav", "flac", "opus"], help="Audio format")
    parser.add_argument("--subtitles", action="store_true", help="Download subtitles")
    parser.add_argument("--metadata", action="store_true", help="Only fetch metadata (no download)")
    
    args = parser.parse_args()
    ingest_url(args.url, args.output_dir, args.format, args.extract_audio, args.audio_format, args.subtitles, args.metadata)