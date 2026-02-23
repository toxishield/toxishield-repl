"""
Configuration for Multiclass Toxicity Classification Research

This file contains all configuration settings for the prompt engineering
iteration study. Update these settings as needed for different experiments.
"""

import os
import sys
import logging
import importlib
from pathlib import Path

# Project root (repo root)
PROJECT_ROOT = Path(__file__).parent.parent.parent

# communication-coach lives at repo root
COMMUNICATION_COACH_DIR = PROJECT_ROOT / "communication-coach"
if str(COMMUNICATION_COACH_DIR) not in sys.path:
    sys.path.insert(0, str(COMMUNICATION_COACH_DIR))

# Logging setup
_logger = None


def get_logger():
    """Get or create the iteration logger (dual output: console + file)"""
    global _logger
    if _logger is None:
        _logger = logging.getLogger("iteration")
        _logger.setLevel(logging.INFO)
        _logger.handlers.clear()

        # Console handler (outputs like print)
        console_handler = logging.StreamHandler(sys.stdout)
        console_handler.setFormatter(logging.Formatter("%(message)s"))
        _logger.addHandler(console_handler)

        # File handler (saves to iteration.log)
        log_file = get_iteration_dir() / "iteration.log"
        log_file.parent.mkdir(parents=True, exist_ok=True)
        file_handler = logging.FileHandler(log_file, mode="a")
        file_handler.setFormatter(logging.Formatter("%(asctime)s - %(message)s"))
        _logger.addHandler(file_handler)

    return _logger


def log(*args, **kwargs):
    """Print-like function that logs to both console and file"""
    message = " ".join(str(arg) for arg in args)
    get_logger().info(message)


config = {
    # Current iteration number (update this for each iteration)
    # This automatically loads the corresponding prompt from iterations/iter-X/prompt.py
    "current_iteration": 4,
    # Model configuration
    # NOTE: openai-inference.py uses the OpenAI client — it supports GPT-4o/GPT-4o-mini.
    # The best paper result (Table 4) was produced by Claude 3.5 Sonnet via the Anthropic API.
    # To reproduce Claude results, use the Anthropic client with ANTHROPIC_API_KEY
    # and model name "claude-3-5-sonnet-20240620". The stored results are in
    # iterations/iter_4/results-claude-3.5-sonnet.csv and can be evaluated directly
    # with evaluate.py without re-running inference.
    "model": {
        "name": "gpt-4o",  # Options: gpt-4o-mini, gpt-4o, gpt-4-turbo
        "temperature": 0,  # 0 for deterministic, 0.7 for creative
        "max_tokens": 2500,  # Maximum tokens in response
        "top_p": 1,
        "frequency_penalty": 0,
        "presence_penalty": 0,
    },
    # Dataset configuration
    "dataset": {
        "input_path": "communication-coach/data/multiclass-dataset-full.csv",
        # For testing, you can use a subset:
        "sample_size": None,  # None = full dataset, or set to a number (e.g., 20)
    },
    # Output configuration
    "output": {
        "delimiter": "|",  # Delimiter for CSV (single character for pandas compatibility)
        "include_rationale": True,  # Set to True if prompt requests rationale
        "save_full_response": True,  # Save complete API response
    },
    # API configuration
    "api": {
        "openai_api_key": os.getenv("OPENAI_API_KEY", ""),
        "rate_limit_delay": 0.012,  # Seconds between requests (5000 req/min = 0.012s)
        "retry_attempts": 2,
        "retry_delay": 15,  # 90 seconds for rate limit errors
    },
    # Evaluation configuration
    "evaluation": {
        "categories": [
            "None: Is not toxic",
            "Profanity: cursing, expletives, swearing",
            "Trolling: posts or makes inflammatory, insincere, digressive, extraneous, or off-topic messages",
            "Insult: Insulting another person, person's relatives, or their works",
            "Self deprecation: Self-deprecating humor, and jokes and puns with profanities",
            "Others: Toxic but fits none of the above",
            "Entitlement: make demands of people or projects as if the author had an expectation due to a contractual relationship or payment",
            "Identity attack: Attacking a person's identity (e.g., race, religion, nationality, gender or sexual orientation)",
            "Threats: Aggressive behavior or threatening another person or a community",
            "Obscenity: Implicit or explicit reference to sexual activities",
            "Flirtation: Unwanted sexual attention or flirtation",
            "Arrogance: author imposes their view on others from a position of perceived authority or superiority",
        ],
        "binary_labels": {
            "toxic": 1,
            "non_toxic": 0,
        },
    },
}


def get_config():
    """
    Get the current configuration dictionary.

    Returns:
        dict: Configuration dictionary with all settings
    """
    return config


def get_system_prompt():
    """
    Dynamically load and return the system prompt for the current iteration.

    Returns:
        str: System prompt text

    Raises:
        ImportError: If the prompt file for the current iteration doesn't exist
    """
    iteration_num = config["current_iteration"]
    iteration_name = f"iter_{iteration_num}"

    try:
        # Use proper package import
        module_name = f"iterations.{iteration_name}.prompt"
        prompt_module = importlib.import_module(module_name)
        return prompt_module.SYSTEM_PROMPT
    except (ImportError, AttributeError) as e:
        raise ImportError(
            f"Failed to load prompt for iteration {iteration_num}. "
            f"Make sure iterations/{iteration_name}/prompt.py exists and contains SYSTEM_PROMPT. "
            f"Error: {str(e)}"
        )


def get_iteration_name():
    """
    Get the current iteration name

    Returns:
        str: Iteration name
    """
    return f"iter_{config['current_iteration']}"


def get_output_path(filename=None):
    """
    Get the full output path for results.
    Results are saved in the iteration directory (iterations/iter-X/).

    Args:
        filename (str, optional): Specific filename. If None, generates default results.csv.

    Returns:
        Path: Full path to output file
    """
    iteration_dir = get_iteration_dir()
    iteration_dir.mkdir(parents=True, exist_ok=True)

    if filename is None:
        filename = "results.csv"

    return iteration_dir / filename


def get_input_path():
    """
    Get the full input path for the dataset.

    Returns:
        Path: Full path to input dataset
    """
    return PROJECT_ROOT / config["dataset"]["input_path"]


def get_iteration_dir():
    """
    Get the directory path for the current iteration.

    Returns:
        Path: Full path to iteration directory
    """
    iteration_name = get_iteration_name()
    iteration_dir = COMMUNICATION_COACH_DIR / "iterations" / iteration_name
    return iteration_dir
