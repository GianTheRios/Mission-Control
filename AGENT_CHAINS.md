# Agent Chains

Pre-built multi-agent workflows that run automatically.

## Available Chains

### research-to-content
**Description:** Scout researches a topic, then Copysmith creates content from findings
**Agents:** Scout → Copysmith
**Use case:** TikTok trend research → hook writing, competitor analysis → counter-positioning content

**Steps:**
1. Scout researches: "Find TikTok trends for [topic]"
2. Scout writes findings to output
3. Copysmith reads findings, writes: "Create 3 hooks based on these trends"
4. Final output: Research + content in one flow

### monitor-and-report  
**Description:** Scout monitors something continuously, reports weekly
**Agents:** Scout (recurring)
**Use case:** Track competitor pricing, monitor hashtag performance

**Steps:**
1. Scout checks [source] every 6 hours
2. Appends new findings to running report
3. Marks significant changes for your attention

### audit-and-fix
**Description:** Scout audits something, Copysmith proposes fixes
**Agents:** Scout → Copysmith
**Use case:** GitHub security audit → remediation plan, copy audit → rewrite suggestions

## Creating Custom Chains

Chains are defined in `chains/{chain-id}.json`:

```json
{
  "id": "my-chain",
  "name": "My Custom Chain",
  "description": "What this chain does",
  "steps": [
    {
      "agent": "scout",
      "task": "Research {topic}",
      "outputKey": "research"
    },
    {
      "agent": "copysmith", 
      "task": "Write content based on: {research}",
      "inputFrom": "research"
    }
  ]
}
```

## Running Chains

From Mission Control:
1. Click "Chains" menu
2. Select chain
3. Fill in variables (e.g., {topic})
4. Click RUN CHAIN
5. Watch progress in real-time

## Chain Status

- **queued** → waiting to start
- **running: Step X/Y** → actively working
- **waiting** → step complete, next agent spawning
- **completed** → all steps done
- **broken** → chain stopped (error or manual break)
