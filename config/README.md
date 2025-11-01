# MOBPC Chat Agent Configuration

This folder contains configuration files for the MOBPC chat agent (MOB) in both Arabic and English versions.

## Files

### Config Files
- `mobpc_config_ar.json` - Arabic configuration
- `mobpc_config_en.json` - English configuration

### Persona Files
- `mobpc_persona_ar.txt` - Arabic persona description
- `mobpc_persona_en.txt` - English persona description

### Knowledge Base
- `mobpc_knowledge_ar.json` - Arabic knowledge base
- `mobpc_knowledge_en.json` - English knowledge base

### Utility
- `language_detector.js` - Automatically detects user language (Arabic/English)

## Bilingual Mode

The chat agent can automatically detect the language of the user's first message and switch to the appropriate persona. This is handled by the `language_detector.js` utility.

## Technical Terms in Arabic Context

For Arabic conversations, technical terms (like RAM, GPU, FPS) should remain in English while the rest of the message is in Arabic. This is a common practice in Omani gaming communities and provides a more authentic conversational experience.

Example:
```
"عندنا Build جديد بمعالج i7 و كرت RTX 5070 ممتاز للألعاب الثقيلة"
```

## Tone Examples

The agent uses a friendly, conversational tone that reflects authentic Omani dialect. Example phrases have been included in the persona files to guide the agent's responses.

## Usage

These configuration files are designed to work with the Windsurf system for deploying AI agents in a production environment.
