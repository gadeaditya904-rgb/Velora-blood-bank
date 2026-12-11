import { Component, useEffect, useState } from 'react';

export function useStaticScene(reduceMotion = false) {
  const [smallScreen, setSmallScreen] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia?.('(max-width: 760px)').matches
  ));

  useEffect(() => {
    const query = window.matchMedia?.('(max-width: 760px)');
    if (!query) return undefined;
    const update = (event) => setSmallScreen(event.matches);
    setSmallScreen(query.matches);
    query.addEventListener?.('change', update);
    query.addListener?.(update);
    return () => {
      query.removeEventListener?.('change', update);
      query.removeListener?.(update);
    };
  }, []);

  return reduceMotion || smallScreen;
}

export default class SceneErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) console.warn('3D scene unavailable; showing its static fallback.', error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
