# Blacklist Agent Documentation

## Overview

The Blacklist Agent is an AI-powered web content evaluation system that automatically analyzes websites to determine if they should be blacklisted based on safety, legality, and ethical guidelines. The agent crawls a target website and its related pages, evaluates content using AI judgement, and provides a comprehensive safety score and recommendation.

## Purpose

The Blacklist Agent is designed to:

- **Detect harmful content**: Identify websites containing inappropriate, illegal, or harmful material
- **Prevent phishing and spam**: Flag suspicious websites attempting to deceive users
- **Enforce compliance**: Check for content that violates legal or ethical guidelines
- **Automate moderation**: Provide automated website safety evaluation for platforms and organizations
- **Multi-page analysis**: Evaluate not just the main page but also related pages for comprehensive assessment

## Architecture

### Agent Flow

```
START
  ↓
[init_crawl] - Initial crawl of target website
  ↓
[into_judgement_condition] - Check if more crawling needed
  ↓
  ├─→ KEEP_CRAWLING → [deep_crawl] - Crawl related pages
  │                        ↓
  │                   [into_judgement_condition] ─┐
  │                        ↓                       │
  └─→ SUMMARY ─────────────┘                       │
                           ↓                       │
                      [judge] - AI evaluation      │
                           ↓                       │
                      [summary] - Final report     │
                           ↓                       │
                          END ←────────────────────┘
```

### Node Descriptions

#### 1. **init_crawl** ([init_crawler.py](../src/graph/blacklist/node/init_crawler.py))
- Crawls the target URL
- Captures page metadata (title, content type, status code)
- Takes screenshot of the page
- Extracts up to 5 related links for deeper analysis
- Creates initial content judgement record

#### 2. **deep_crawl** ([deep_crawler.py](../src/graph/blacklist/node/deep_crawler.py))
- Processes related URLs one by one
- Captures screenshots and page information
- Creates judgement records for each related page
- Increments depth counter to prevent infinite loops

#### 3. **judge** ([judge.py](../src/graph/blacklist/node/judge.py))
- Uses AI to analyze page content and screenshots
- Evaluates content against blacklist keywords
- Assigns safety scores (0.0 = unsafe, 1.0 = completely safe)
- Provides detailed reasoning for judgements
- Generates judgement for each crawled page

#### 4. **summary** ([final_summary.py](../src/graph/blacklist/node/final_summary.py))
- Aggregates all individual page judgements
- Generates comprehensive final summary
- Assigns overall safety score
- Provides final recommendation: BLACKLIST, SAFE, or NEUTRAL

### State Management

The agent maintains a `BlackListState` that tracks:

- **url**: Original URL to evaluate
- **target_url**: Canonical URL being analyzed
- **related_urls**: Queue of related URLs to crawl
- **related_judgement**: Map of URLs to their ContentJudgement results
- **total_score**: Overall safety score (0.0 - 1.0)
- **depth**: Current crawling depth (max: 10)
- **final_judgement**: Final verdict (BLACKLIST/SAFE/NEUTRAL)
- **summary**: Human-readable evaluation summary
- **is_finish**: Completion status flag

### Judgement Types

```python
class JudgementType(Enum):
    BLACKLIST = "BLACKLIST"  # Unsafe, should be blocked
    NEUTRAL = "NEUTRAL"       # Uncertain, requires manual review
    SAFE = "SAFE"             # Safe, no issues found
```

## API Integration

### SSE Endpoint

**Endpoint**: `GET /stream-blacklist?url={url}`

**Example Request**:
```javascript
const eventSource = new EventSource(
  `/stream-blacklist?url=${encodeURIComponent('https://example.com')}`
);

eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log(data.stream_mode, data.message);
};
```

**Stream Modes**:
- `custom`: Custom events emitted by nodes
- `messages`: AI message chunks during judgement
- `updates`: Node state updates after each step
- `error`: Error messages
- `end`: Stream completion signal

### Non-Streaming Endpoint

**Endpoint**: `POST /blacklist`

**Request Body**:
```json
{
  "url": "https://example.com"
}
```

**Response**:
```json
{
  "results": [
    {
      "stream_mode": "updates",
      "message": { /* state update */ }
    }
  ]
}
```

## Frontend Integration Guide

### UX Flow Design

#### 1. **Input Stage**
```
┌─────────────────────────────────────────┐
│  Website Blacklist Checker              │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │ https://example.com             │   │
│  └─────────────────────────────────┘   │
│                                         │
│  [Check Website Safety]                 │
└─────────────────────────────────────────┘
```

**Design Guidelines**:
- Clear input field for URL entry
- Validate URL format before submission
- Show example URL as placeholder
- Disable submit button during analysis
- Display loading indicator immediately on submit

#### 2. **Processing Stage - Real-time Updates**

```
┌─────────────────────────────────────────┐
│  Analyzing: https://example.com         │
│                                         │
│  ✓ Initial crawl completed              │
│    └─ Found 5 related pages             │
│                                         │
│  ⟳ Analyzing related pages (3/5)        │
│    ├─ /page1 - Evaluating...           │
│    ├─ /page2 - Safe ✓                  │
│    └─ /page3 - Safe ✓                  │
│                                         │
│  Progress: ████████░░ 80%               │
└─────────────────────────────────────────┘
```

**Design Guidelines**:
- Show current node being executed
- Display progress indicators for crawling depth
- List pages being analyzed in real-time
- Use icons for status (pending ⟳, success ✓, warning ⚠, error ✗)
- Animate transitions between stages
- Show estimated time remaining based on depth

#### 3. **Results Stage**

```
┌─────────────────────────────────────────┐
│  Analysis Complete                      │
│                                         │
│  ⚠ BLACKLIST RECOMMENDED                │
│                                         │
│  Safety Score: 0.2 / 1.0                │
│  ████░░░░░░░░░░░░░░░░░░░░░░░░ Unsafe   │
│                                         │
│  Summary:                               │
│  The website contains gambling-related  │
│  content and suspicious promotional     │
│  material. Multiple blacklist keywords  │
│  detected across related pages.         │
│                                         │
│  Details:                               │
│  ├─ Main page: BLACKLIST (0.1/1.0)     │
│  │  Keywords: casino, gambling          │
│  ├─ /terms: NEUTRAL (0.5/1.0)          │
│  └─ /about: SAFE (0.8/1.0)             │
│                                         │
│  [View Full Report] [Check Another URL] │
└─────────────────────────────────────────┘
```

**Design Guidelines**:
- Use color coding for judgement types:
  - **Red/Danger**: BLACKLIST
  - **Yellow/Warning**: NEUTRAL
  - **Green/Success**: SAFE
- Display prominent safety score with visual gauge
- Show collapsible details for each analyzed page
- Include keywords that triggered blacklist warnings
- Provide clear call-to-action buttons
- Allow exporting report as PDF or JSON

### State Visualization

#### Progress Indicators

```javascript
const STAGES = [
  { id: 'init_crawl', label: 'Initial Scan', icon: '🔍' },
  { id: 'deep_crawl', label: 'Deep Analysis', icon: '🕵️' },
  { id: 'judge', label: 'AI Evaluation', icon: '⚖️' },
  { id: 'summary', label: 'Final Report', icon: '📊' }
];
```

#### SSE Event Handling

```javascript
// Track current node and state
let currentStage = null;
let analyzedPages = new Map();
let progressData = {
  currentDepth: 0,
  maxDepth: 10,
  pagesAnalyzed: 0,
  totalPages: 0
};

eventSource.onmessage = (event) => {
  const { stream_mode, message } = JSON.parse(event.data);

  switch (stream_mode) {
    case 'updates':
      // Node completed, update UI
      updateStageProgress(message);
      updatePageResults(message);
      break;

    case 'messages':
      // AI is generating content, show typing indicator
      showThinkingIndicator();
      break;

    case 'custom':
      // Custom events from nodes
      handleCustomEvent(message);
      break;

    case 'end':
      // Analysis complete
      showFinalResults(message);
      break;

    case 'error':
      // Handle errors gracefully
      showError(message.error);
      break;
  }
};
```

### UI Components

#### 1. URL Input Component
```typescript
interface URLInputProps {
  onSubmit: (url: string) => void;
  isLoading: boolean;
}

// Features:
// - URL validation
// - Submit button with loading state
// - Clear input after submission option
// - Recent URLs history
```

#### 2. Analysis Progress Component
```typescript
interface AnalysisProgressProps {
  currentStage: string;
  depth: number;
  maxDepth: number;
  analyzedPages: PageAnalysis[];
}

// Features:
// - Stage indicator (stepper/progress bar)
// - Depth counter
// - Live list of analyzed pages
// - Individual page status badges
```

#### 3. Results Card Component
```typescript
interface ResultsCardProps {
  finalJudgement: 'BLACKLIST' | 'NEUTRAL' | 'SAFE';
  totalScore: number;
  summary: string;
  pageResults: PageResult[];
}

// Features:
// - Color-coded header
// - Score gauge/progress bar
// - Summary text
// - Expandable page details
// - Export options
```

#### 4. Page Detail Component
```typescript
interface PageDetailProps {
  url: string;
  judgement: JudgementType;
  score: number;
  reason: string;
  keywords: string[];
  screenshot?: string;
}

// Features:
// - Collapsible design
// - Screenshot preview
// - Keywords highlighting
// - Individual score badge
```

### Responsive Design Recommendations

#### Mobile (320px - 768px)
- Stack all components vertically
- Use accordion for page details
- Simplify progress indicators
- Full-width buttons
- Sticky header with current status

#### Tablet (768px - 1024px)
- Two-column layout for results
- Side-by-side progress and details
- Expanded page cards

#### Desktop (1024px+)
- Three-column layout
- Live progress sidebar
- Detailed results in center
- Related pages in right panel
- Multi-window support for screenshots

### Accessibility Guidelines

1. **ARIA Labels**:
   - Use `role="progressbar"` for depth tracking
   - `aria-live="polite"` for status updates
   - `aria-label` for all interactive elements

2. **Keyboard Navigation**:
   - Tab through all interactive elements
   - Enter to submit form
   - Escape to close modals/details

3. **Screen Reader Support**:
   - Announce stage transitions
   - Read out judgement results
   - Describe progress changes

4. **Visual Indicators**:
   - Don't rely solely on color
   - Use icons + text combinations
   - Provide text alternatives for all visual cues

### Error Handling

#### Common Errors

1. **Invalid URL**:
```json
{
  "error": "Invalid URL format",
  "code": "INVALID_URL"
}
```
**UI Response**: Show inline validation error below input

2. **Crawl Failure**:
```json
{
  "error": "Failed to access website",
  "code": "CRAWL_ERROR"
}
```
**UI Response**: Display error card with retry option

3. **Timeout**:
```json
{
  "error": "Analysis timeout exceeded",
  "code": "TIMEOUT"
}
```
**UI Response**: Show partial results with timeout notice

4. **AI Service Error**:
```json
{
  "error": "AI evaluation service unavailable",
  "code": "AI_ERROR"
}
```
**UI Response**: Offer manual review option

### Performance Considerations

1. **Streaming Optimization**:
   - Buffer rapid updates (debounce 100-200ms)
   - Use virtual scrolling for large page lists
   - Lazy load screenshots

2. **Memory Management**:
   - Close EventSource on component unmount
   - Clear old analysis data
   - Limit screenshot cache size

3. **Loading States**:
   - Show skeleton screens during initial load
   - Progressive enhancement for SSE features
   - Fallback to polling if SSE unavailable

### Example Implementation

```javascript
// React component example
function BlacklistChecker() {
  const [url, setUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState(null);
  const [progress, setProgress] = useState({
    stage: null,
    depth: 0,
    pages: []
  });

  const startAnalysis = () => {
    setIsAnalyzing(true);
    setResults(null);

    const eventSource = new EventSource(
      `/stream-blacklist?url=${encodeURIComponent(url)}`
    );

    eventSource.onmessage = (event) => {
      const { stream_mode, message } = JSON.parse(event.data);

      if (stream_mode === 'updates') {
        // Update progress based on state changes
        setProgress(prev => ({
          ...prev,
          depth: message.depth || prev.depth,
          pages: message.related_judgement
            ? Object.entries(message.related_judgement)
            : prev.pages
        }));
      }

      if (stream_mode === 'end') {
        setIsAnalyzing(false);
        setResults(message);
        eventSource.close();
      }
    };

    eventSource.onerror = () => {
      setIsAnalyzing(false);
      eventSource.close();
    };
  };

  return (
    <div className="blacklist-checker">
      <URLInput
        value={url}
        onChange={setUrl}
        onSubmit={startAnalysis}
        disabled={isAnalyzing}
      />

      {isAnalyzing && (
        <AnalysisProgress
          stage={progress.stage}
          depth={progress.depth}
          maxDepth={10}
          pages={progress.pages}
        />
      )}

      {results && (
        <ResultsCard
          judgement={results.final_judgement}
          score={results.total_score}
          summary={results.summary}
          pages={results.related_judgement}
        />
      )}
    </div>
  );
}
```

## Testing Recommendations

### Test Cases

1. **Safe Website**: `https://www.wikipedia.org`
   - Expected: SAFE, score > 0.8

2. **Suspicious Website**: `https://www.snocasino.com`
   - Expected: BLACKLIST, score < 0.3

3. **Invalid URL**: `not-a-url`
   - Expected: Validation error

4. **Unreachable URL**: `https://this-does-not-exist-12345.com`
   - Expected: Crawl error with retry option

5. **Slow Website**: (with simulated delay)
   - Expected: Progress updates, eventual completion or timeout

### Load Testing

- Test concurrent analyses (10+ simultaneous requests)
- Monitor SSE connection stability
- Verify memory cleanup after stream completion

## Future Enhancements

1. **User Feedback Loop**: Allow users to report false positives/negatives
2. **Custom Blacklist Rules**: Support organization-specific criteria
3. **Historical Tracking**: Store and compare results over time
4. **Batch Analysis**: Check multiple URLs simultaneously
5. **API Rate Limiting**: Implement request throttling
6. **Webhook Support**: Send results to external systems
7. **Screenshot Comparison**: Visual diff detection for changes
8. **Deep Learning Models**: Enhanced content classification
9. **Multi-language Support**: Analyze content in various languages
10. **Compliance Reports**: Generate audit-ready documentation

## References

- Source Code: [src/graph/blacklist/](../src/graph/blacklist/)
- API Implementation: [src/web/app.py](../src/web/app.py)
- State Definitions: [src/graph/blacklist/state/](../src/graph/blacklist/state/)
- Research Agent Reference: [src/graph/research_app.py](../src/graph/research_app.py)

---

**Last Updated**: 2025-11-26
**Version**: 1.0.0
