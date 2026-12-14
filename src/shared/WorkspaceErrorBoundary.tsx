import { Component, type ReactNode } from 'react';
import { DataState } from './operational-ui';

export class WorkspaceErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <DataState state="error" title="Expedition workspace could not be displayed" description="The interface failed to render. Saved local planning drafts and demo records remain in browser storage. Reload the workspace to recover." onRetry={() => window.location.reload()} /> : this.props.children;
  }
}
