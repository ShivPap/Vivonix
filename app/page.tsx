import { HomeStory } from "@/components/home/Story";
import { SceneMount } from "@/components/canvas/SceneMount";

export default function Home() {
  return (
    <>
      {/* The home page is one continuous 3D world; each stop moves the camera through it. */}
      <SceneMount id="home" />
      <HomeStory />
    </>
  );
}
