import React from "react";
import { useNavigate } from "react-router-dom";
import ChatWindow from "../ai/ChatWindow";
import { useDataset } from "../hooks/useDataset";
import EmptyState from "../components/common/EmptyState";

export default function AIChat() {
  const navigate = useNavigate();
  const { activeDataset } = useDataset();

  if (!activeDataset) {
    return (
      <EmptyState
        title="Select a dataset to start chatting"
        description="The AI Business Assistant calculates real metrics from your active dataset before answering."
        actionLabel="Upload Dataset"
        onAction={() => navigate("/upload")}
      />
    );
  }

  return <ChatWindow dataset={activeDataset} />;
}
