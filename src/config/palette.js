export function readVeloraPalette() {
  const styles = getComputedStyle(document.documentElement);
  return {
    ink: styles.getPropertyValue('--ink').trim(),
    accent: styles.getPropertyValue('--accent').trim(),
    paper: styles.getPropertyValue('--paper').trim(),
  };
}
