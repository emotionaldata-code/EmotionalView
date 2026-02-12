import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class InteractionManager {
    private readonly controls: OrbitControls;
    private readonly raycaster: THREE.Raycaster;
    private readonly mouse: THREE.Vector2;
    private hoveredMesh: THREE.Mesh | null = null;

    public onHover?: (id: number | null) => void;

    constructor(camera: THREE.Camera, domElement: HTMLElement) {
        this.controls = new OrbitControls(camera, domElement);
        this.controls.enableDamping = true;

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        window.addEventListener('mousemove', this.onMouseMove.bind(this));
    }

    private onMouseMove(event: MouseEvent) {
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    }

    public update(camera: THREE.Camera, objects: THREE.Object3D[]) {
        this.controls.update();
        this.handlePicking(camera, objects);
    }

    public setTarget(z: number) {
        this.controls.target.set(0, 0, z);
    }

    private handlePicking(camera: THREE.Camera, objects: THREE.Object3D[]) {
        this.raycaster.setFromCamera(this.mouse, camera);
        const intersects = this.raycaster.intersectObjects(objects, true);

        if (intersects.length > 0) {
            let target = intersects[0].object as THREE.Mesh;
            // Ensure we hit a mesh with data, traversing up from wireframes if needed
            while (target && !target.userData.id && target.parent) {
                target = target.parent as THREE.Mesh;
            }

            if (this.hoveredMesh !== target) {
                this.clearHover();
                this.hoveredMesh = target;
                this.setEmissive(this.hoveredMesh, 0x444444);
                this.onHover?.(this.hoveredMesh.userData.id);
            }
        } else if (this.hoveredMesh) {
            this.clearHover();
            this.onHover?.(null);
            this.hoveredMesh = null;
        }
    }

    private clearHover() {
        if (this.hoveredMesh) {
            this.setEmissive(this.hoveredMesh, 0x000000);
        }
    }

    private setEmissive(mesh: THREE.Mesh, color: number) {
        if (mesh.material instanceof THREE.MeshPhongMaterial) {
            mesh.material.emissive.setHex(color);
        }
    }
}
