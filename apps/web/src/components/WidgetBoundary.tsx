"use client";

import React from "react";
import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/Button";

interface WidgetBoundaryProps {
  children: React.ReactNode;
}

interface WidgetBoundaryState {
  error: Error | null;
}

class WidgetBoundary extends React.Component<WidgetBoundaryProps, WidgetBoundaryState> {
  state: WidgetBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): WidgetBoundaryState {
    return { error };
  }

  handleRetry = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (error) {
      return (
        <div
          role="alert"
          className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center"
        >
          <TriangleAlert className="h-5 w-5 text-destructive" aria-hidden />
          <p className="text-sm font-medium">This widget crashed</p>
          <p className="max-w-full break-words text-xs text-muted-foreground">{error.message}</p>
          <Button variant="outline" size="sm" onClick={this.handleRetry}>
            Retry
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default WidgetBoundary;
