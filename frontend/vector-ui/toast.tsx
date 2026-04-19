import * as React from "react";

export interface ToastProps {
  id?: string;
  open?: boolean;
  variant?: "default" | "destructive";
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}

export interface ToastActionElement extends React.ReactElement {}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function ToastViewport() {
  return null;
}

export function Toast({ children }: ToastProps) {
  return <>{children}</>;
}

export function ToastTitle({ children }: { children: React.ReactNode }) {
  return <strong>{children}</strong>;
}

export function ToastDescription({ children }: { children: React.ReactNode }) {
  return <span>{children}</span>;
}

export function ToastClose() {
  return null;
}

export function ToastAction({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
