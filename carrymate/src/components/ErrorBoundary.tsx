import React from 'react';

type ErrorBoundaryState = {
  hasError: boolean;
  error: unknown;
};

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: unknown) {
    return { hasError: true, error };
  }

  componentDidCatch(error: unknown) {
    console.error('Unhandled UI error:', error);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const devError =
      import.meta.env.DEV && this.state.error instanceof Error
        ? this.state.error.message
        : null;

    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md p-6 rounded-lg border border-red-500/30 bg-red-500/10">
          <h2 className="text-lg font-semibold text-text-primary mb-2">
            Something went wrong
          </h2>
          <p className="text-sm text-text-secondary mb-4">
            The app hit an unexpected error. You can retry or reload the page.
          </p>
          {devError && (
            <p className="text-xs text-red-300 mb-4 break-words">{devError}</p>
          )}
          <div className="flex gap-2">
            <button
              onClick={this.handleRetry}
              className="flex-1 h-10 rounded-md bg-background-glass text-text-primary text-sm font-medium hover:bg-background-glass-heavy transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={() => window.location.reload()}
              className="flex-1 h-10 rounded-md gradient-button text-sm font-medium"
            >
              Reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
