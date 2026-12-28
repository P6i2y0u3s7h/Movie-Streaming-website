import React from 'react';
import { tryRecoverFromChunkError } from '../../utils/lazyWithRetry';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || '',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[ErrorBoundary] Uncaught application error:', error, info);
    tryRecoverFromChunkError(error);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleReload = (): void => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="cv-error-screen" role="alert">
          <div className="cv-error-card">
            <div className="cv-error-icon" aria-hidden="true">!</div>
            <h1 className="cv-error-title">Something went wrong</h1>
            <p className="cv-error-description">
              Unable to load this page. Please try again.
            </p>
            <div className="cv-error-actions">
              <button
                type="button"
                onClick={this.handleReload}
                className="cv-error-btn-primary"
              >
                Reload CineVault
              </button>
              <button
                type="button"
                onClick={this.handleRetry}
                className="cv-error-btn-secondary"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
