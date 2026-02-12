#!/usr/bin/env python3
"""
Inference script for toxicity classification using OpenAI API.
Processes training data and outputs classification results.
"""

import sys
import json
import time
import re
import pandas as pd
from pathlib import Path
from openai import OpenAI
from dotenv import load_dotenv

# Load environment variables from .env file in scripts/
project_root = Path(__file__).parent.parent.parent
dotenv_path = project_root / "scripts" / ".env"
load_dotenv(dotenv_path)

# Import configuration
from config import (
    config,
    get_system_prompt,
    get_iteration_name,
    get_output_path,
    get_input_path,
    log,
)


def chat_completion(client, prompt):
    """Send chat completion request to OpenAI API"""
    try:
        response = client.chat.completions.create(
            model=config["model"]["name"],
            messages=prompt,
            temperature=config["model"]["temperature"],
            top_p=config["model"]["top_p"],
            frequency_penalty=config["model"]["frequency_penalty"],
            presence_penalty=config["model"]["presence_penalty"],
            max_tokens=config["model"]["max_tokens"],
        )
        return response
    except Exception as e:
        log(f"OpenAI API Error: {e}")
        return None


def classify(client, text):
    """
    Classify a single text sample.

    Raises:
        ImportError/ModuleNotFoundError: Critical - prompt module missing
        SystemExit: Critical configuration error
    """
    try:
        prompt = [
            {"role": "system", "content": get_system_prompt()},
            {"role": "user", "content": text},
        ]

        response = chat_completion(client, prompt)
        if not response:
            return None

        message_content = response.choices[0].message.content
        log(f"Response: {message_content}")

        return {
            "out": message_content,
            "id": response.id,
            "usage": response.usage.model_dump(),
            "response": response.model_dump(),
        }
    except (ImportError, ModuleNotFoundError) as e:
        # Critical error - cannot continue without prompt
        log(f"\n❌ CRITICAL ERROR: {e}")
        log("Cannot proceed without system prompt. Exiting immediately.")
        sys.exit(1)
    except Exception as e:
        # Transient errors (API issues, network problems)
        log(f"Classification Error: {e}")
        return None


def parse_classification(message):
    """Parse classification output (XML or simple format)"""
    # Try XML format first
    categories_match = re.search(r"<categories>(.*?)</categories>", message, re.DOTALL)

    # Try to match rationale with closing tag first
    rationale_match = re.search(r"<rationale>(.*?)</rationale>", message, re.DOTALL)

    # If no closing tag, capture everything after <rationale> opening tag
    if not rationale_match:
        rationale_match = re.search(r"<rationale>(.*?)$", message, re.DOTALL)

    if categories_match:
        classifications = categories_match.group(1).strip()
        rationale = (
            rationale_match.group(1).strip() if rationale_match else "No rationale"
        )
    else:
        # Simple format fallback
        classifications = message.strip()
        rationale = "N/A"

    return classifications, rationale


def main():
    """Main inference pipeline"""

    # Validate API key
    api_key = config["api"]["openai_api_key"]
    if not api_key:
        log("Error: OPENAI_API_KEY environment variable not set")
        sys.exit(1)

    # Initialize OpenAI client
    client = OpenAI(api_key=api_key)

    # Setup paths
    input_path = get_input_path()
    output_path = get_output_path()

    # Print configuration
    iteration_name = get_iteration_name()
    log("\n" + "=" * 60)
    log("🔬 Toxicity Classification Inference")
    log("=" * 60)
    log(f"📊 Iteration: {config['current_iteration']} ({iteration_name})")
    log(f"🤖 Model: {config['model']['name']}")
    log(f"🌡️  Temperature: {config['model']['temperature']}")
    log(f"📁 Input: {input_path}")
    log(f"💾 Output: {output_path}")
    log("=" * 60 + "\n")

    # Read input data
    log(f"Reading input data from {input_path}...")
    df = pd.read_csv(input_path)

    # Apply sample size limit if configured
    sample_size = config["dataset"]["sample_size"] or len(df)
    samples_to_process = min(sample_size, len(df))
    df = df.head(samples_to_process)

    log(f"Processing {samples_to_process} samples (total available: {len(df)})...\n")

    # Prepare output data
    results = []

    # Process each row
    for idx, row in df.iterrows():
        log(f"\n[{idx + 1}/{samples_to_process}] Processing ID: {row.get('id', idx)}")
        log(f"Text: {row['text'][:100]}...")

        # Classify
        result = classify(client, row["text"])

        if not result:
            retry_delay = config["api"]["retry_delay"]
            log(
                f"Error processing row {idx + 1}, retrying after {retry_delay} seconds..."
            )
            time.sleep(retry_delay)
            result = classify(client, row["text"])
            if not result:
                log(f"Failed to process row {idx + 1}, skipping...")
                continue

        # Parse output
        classifications, rationale = parse_classification(result["out"])
        log(f"Verdict: {classifications}")

        # Clean message for CSV
        clean_message = (
            result["out"].replace("\n", " ").replace("\r", " ").replace("\t", " ")
        )
        clean_message = re.sub(r"\s+", " ", clean_message).strip()

        # Clean text for CSV
        clean_text = (
            row["text"].replace("\n", " ").replace("\r", " ").replace("\t", " ")
        )
        clean_text = re.sub(r"\s+", " ", clean_text).strip()

        # Build result row
        result_row = {
            "row": idx + 1,
            "id": row.get("id", idx),
            "text": clean_text,
            "label_original": row.get("final_label", "N/A"),
            "is_toxic": row.get("final_binary_label", "N/A"),
            "classification": classifications,
            "rationale": rationale if config["output"]["include_rationale"] else "",
            "output_full": clean_message,
            "msg_id": result["id"],
            "usage": json.dumps(result["usage"]),
            "response_full": json.dumps(result["response"]),
        }

        results.append(result_row)

        # Rate limiting - sleep between requests
        if idx < samples_to_process - 1:
            time.sleep(config["api"]["rate_limit_delay"])

    # Save results
    log(f"\n\nSaving results to {output_path}...")
    results_df = pd.DataFrame(results)

    # Remove rationale column if not included
    if not config["output"]["include_rationale"]:
        results_df = results_df.drop(columns=["rationale"])

    # Save with custom delimiter if specified
    delimiter = config["output"]["delimiter"]
    if delimiter != ",":
        results_df.to_csv(output_path, sep=delimiter, index=False)
    else:
        results_df.to_csv(output_path, index=False)

    log(f"✅ Processing complete! Results saved to {output_path}")
    log(f"📊 Total processed: {len(results)} samples\n")


if __name__ == "__main__":
    main()
