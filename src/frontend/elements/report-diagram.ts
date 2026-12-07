/** Presentation-only connector geometry; text remains in normal document flow. */
class ReportDiagram extends HTMLElement {
  private resize?: ResizeObserver;
  private mutations?: MutationObserver;
  private frame = 0;

  connectedCallback() {
    this.resize = new ResizeObserver(this.schedule);
    this.resize.observe(this);
    this.mutations = new MutationObserver(() => {
      this.observeNodes();
      this.schedule();
    });
    this.mutations.observe(this, { childList: true, subtree: true });
    queueMicrotask(() => {
      if (!this.isConnected) return;
      this.observeNodes();
      this.schedule();
    });
  }

  disconnectedCallback() {
    this.resize?.disconnect();
    this.mutations?.disconnect();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private observeNodes() {
    this.querySelectorAll('.report-diagram__node').forEach((node) => this.resize?.observe(node));
  }

  private schedule = () => {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      const box = this.getBoundingClientRect();
      const circles = [...this.querySelectorAll('.report-diagram__node > span')];
      this.querySelectorAll('line').forEach((line, index) => {
        const start = circles[index]?.getBoundingClientRect();
        const end = circles[index + 1]?.getBoundingClientRect();
        if (!start || !end) return;
        line.setAttribute('x1', String(start.x + start.width / 2 - box.x));
        line.setAttribute('y1', String(start.y + start.height / 2 - box.y));
        line.setAttribute('x2', String(end.x + end.width / 2 - box.x));
        line.setAttribute('y2', String(end.y + end.height / 2 - box.y));
      });
    });
  };
}

if (!customElements.get('dimac-report-diagram')) customElements.define('dimac-report-diagram', ReportDiagram);