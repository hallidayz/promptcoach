import PromptCoach from "../components/PromptCoach";

export default function Home() {
  const passwordGateEnabled = Boolean(
    process.env.ACCESS_PASSWORD && String(process.env.ACCESS_PASSWORD).trim()
  );
  return <PromptCoach passwordGateEnabled={passwordGateEnabled} />;
}
