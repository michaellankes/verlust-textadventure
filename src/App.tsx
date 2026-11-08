import { useEffect, useState } from "react";
import type { Story } from "./types";
import { Player } from "./components/Player";

export default function App() {
  const [story, setStory] = useState<Story | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("story.json")
      .then((res) => {
        if (!res.ok) throw new Error(`story.json: HTTP ${res.status}`);
        return res.json();
      })
      .then((data: Story) => setStory(data))
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) {
    return <div className="load-error">story.json konnte nicht geladen werden: {error}</div>;
  }
  if (!story) {
    return null;
  }
  return <Player story={story} />;
}
