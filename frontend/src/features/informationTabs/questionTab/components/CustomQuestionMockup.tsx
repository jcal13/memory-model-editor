import { KeyboardEvent, useState } from "react";
import styles from "./CustomQuestionMockup.module.css";

const INITIAL_CODE = "lst = [3, 2, 7]\nlst2 = lst\nlst.append(99)";
const INITIAL_PROMPT = "Draw the memory model after all the code has executed.";
const INITIAL_TOPICS = ["Aliasing", "Lists", "Mutation", "Assignment"];

interface CustomQuestionMockupProps {
  onCancel: () => void;
}

export default function CustomQuestionMockup({
  onCancel,
}: CustomQuestionMockupProps) {
  const [prompt, setPrompt] = useState(INITIAL_PROMPT);
  const [code, setCode] = useState(INITIAL_CODE);
  const [topics, setTopics] = useState(INITIAL_TOPICS);
  const [topicDraft, setTopicDraft] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  const addTopic = () => {
    const topic = topicDraft.trim();
    if (topic && !topics.some((existing) => existing.toLowerCase() === topic.toLowerCase())) {
      setTopics((current) => [...current, topic]);
    }
    setTopicDraft("");
  };

  const handleTopicKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addTopic();
    }
  };

  return (
    <div className={styles.container}>
      <label className={styles.field}>
        <span className={styles.label}>Question prompt *</span>
        <textarea
          className={styles.promptInput}
          value={prompt}
          onChange={(event) => {
            setPrompt(event.target.value);
            setShowPreview(false);
          }}
          aria-label="Question prompt"
          rows={2}
          required
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Python code *</span>
        <textarea
          className={styles.codeInput}
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setShowPreview(false);
          }}
          spellCheck={false}
          aria-label="Python code"
          required
        />
      </label>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="custom-question-topic">
          Topics (optional)
        </label>
        <div className={styles.topicList}>
          {topics.map((topic) => (
            <span className={styles.topicChip} key={topic}>
              {topic}
              <button
                type="button"
                aria-label={`Remove topic ${topic}`}
                onClick={() =>
                  setTopics((current) =>
                    current.filter((existing) => existing !== topic),
                  )
                }
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <input
          id="custom-question-topic"
          className={styles.topicInput}
          value={topicDraft}
          onChange={(event) => setTopicDraft(event.target.value)}
          onKeyDown={handleTopicKeyDown}
          placeholder="Add a topic and press Enter"
          aria-label="Add topic"
        />
      </div>

      <p className={styles.notice}>
        This first version supports final memory state questions only.
      </p>

      <div className={styles.actions}>
        <button
          className={styles.cancelButton}
          type="button"
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          className={styles.previewButton}
          type="button"
          onClick={() => setShowPreview(true)}
          disabled={!prompt.trim() || !code.trim()}
        >
          Preview Question
        </button>
      </div>

      {showPreview && (
        <section className={styles.preview} aria-label="Question preview">
          <h2>{prompt}</h2>
          <pre>{code}</pre>
          {topics.length > 0 && (
            <div className={styles.topicList} aria-label="Question topics">
              {topics.map((topic) => (
                <span className={styles.topicChip} key={topic}>
                  {topic}
                </span>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
