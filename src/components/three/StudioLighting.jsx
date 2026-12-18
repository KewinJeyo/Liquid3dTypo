import { Environment, Lightformer } from '@react-three/drei'

export function StudioLighting() {
  return (
    <>
      <ambientLight intensity={0.22} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#050507']} />
        <Lightformer
          form="rect"
          intensity={6.0}
          color="#ffffff"
          position={[0, 5.5, 2.5]}
          rotation={[Math.PI / 2.5, 0, 0]}
          scale={[18, 2.4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={4.2}
          color="#c7d6f2"
          position={[-8.5, 1.4, 2.2]}
          rotation={[0, Math.PI / 2.3, 0]}
          scale={[11, 3.6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={3.5}
          color="#f6efe8"
          position={[8.5, -0.6, 2.4]}
          rotation={[0, -Math.PI / 2.3, 0]}
          scale={[11, 3.2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.7}
          color="#8c95a8"
          position={[0, -5.2, 1.5]}
          rotation={[-Math.PI / 2.2, 0, 0]}
          scale={[18, 4.2, 1]}
        />
        <Lightformer
          form="ring"
          intensity={2.6}
          color="#ffffff"
          position={[0, 0.4, -5.5]}
          scale={[11, 11, 1]}
        />
      </Environment>
    </>
  )
}
