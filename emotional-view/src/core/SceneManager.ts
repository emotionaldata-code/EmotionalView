import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { ElementData } from '../bridge/PageBridge';
import { PageBridge } from '../bridge/PageBridge';


export class SceneManager {
    private scene: THREE.Scene;
    private camera: THREE.PerspectiveCamera;
    private renderer: THREE.WebGLRenderer;
    private controls: OrbitControls;
    private elementGroup: THREE.Group;
    private raycaster: THREE.Raycaster;
    private mouse: THREE.Vector2;
    private hoveredMesh: THREE.Mesh | null = null;

    constructor(container: HTMLElement) {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0a0a0a);

        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 20000);
        // Position camera for a true 3D perspective
        this.camera.position.set(500, 500, 1500);

        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        container.appendChild(this.renderer.domElement);

        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.target.set(0, 0, 0);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const pointLight = new THREE.PointLight(0xffffff, 1);
        pointLight.position.set(1000, 1000, 2000);
        this.scene.add(pointLight);

        this.elementGroup = new THREE.Group();
        this.scene.add(this.elementGroup);

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        window.addEventListener('mousemove', this.onMouseMove.bind(this));
        window.addEventListener('resize', this.onResize.bind(this));

        this.animate();
    }

    private onMouseMove(event: MouseEvent) {
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    }

    private onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    private animate() {
        requestAnimationFrame(this.animate.bind(this));

        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObjects(this.elementGroup.children, true);

        if (intersects.length > 0) {
            // Find the mesh (might be deep in children if we add labels)
            let target = intersects[0].object as THREE.Mesh;
            while (target.parent !== this.elementGroup && target.parent !== null) {
                target = target.parent as THREE.Mesh;
            }

            if (this.hoveredMesh !== target) {
                this.clearHover();
                this.hoveredMesh = target;
                if (this.hoveredMesh.material instanceof THREE.MeshPhongMaterial) {
                    this.hoveredMesh.material.emissive.setHex(0x444444);
                }
                PageBridge.highlightElement(this.hoveredMesh.userData.id);
            }
        } else {
            if (this.hoveredMesh) {
                this.clearHover();
                PageBridge.clearHighlight();
            }
            this.hoveredMesh = null;
        }

        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }

    private clearHover() {
        if (this.hoveredMesh && this.hoveredMesh.material instanceof THREE.MeshPhongMaterial) {
            this.hoveredMesh.material.emissive.setHex(0x000000);
        }
    }

    public renderElements(elements: ElementData[]) {
        // Thorough cleanup
        while (this.elementGroup.children.length > 0) {
            const obj = this.elementGroup.children[0] as THREE.Mesh;
            this.elementGroup.remove(obj);
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
                else obj.material.dispose();
            }
        }

        if (elements.length === 0) return;

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        let maxDepth = 0;

        elements.forEach(el => {
            if (el.width === 0 || el.height === 0) return;
            minX = Math.min(minX, el.x);
            minY = Math.min(minY, el.y);
            maxX = Math.max(maxX, el.x + el.width);
            maxY = Math.max(maxY, el.y + el.height);
            maxDepth = Math.max(maxDepth, el.depth);
        });

        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;

        elements.forEach(el => {
            if (el.width === 0 || el.height === 0) return;

            const geometry = new THREE.PlaneGeometry(el.width, el.height);
            const hue = (el.depth / (maxDepth || 1)) * 0.8;
            const color = new THREE.Color().setHSL(hue, 0.7, 0.5);

            const material = new THREE.MeshPhongMaterial({
                color: color,
                transparent: true,
                opacity: 0.6,
                side: THREE.DoubleSide,
                shininess: 100
            });

            const mesh = new THREE.Mesh(geometry, material);
            mesh.userData = { id: el.id, tagName: el.tagName };

            mesh.position.x = (el.x + el.width / 2) - centerX;
            mesh.position.y = -((el.y + el.height / 2) - centerY);
            mesh.position.z = el.depth * 80; // Even more separation

            this.elementGroup.add(mesh);

            const edg = new THREE.EdgesGeometry(geometry);
            const line = new THREE.LineSegments(edg, new THREE.LineBasicMaterial({ color: 0xffffff, opacity: 0.2, transparent: true }));
            mesh.add(line);
        });

        // Reset controls target to center of elements
        this.controls.target.set(0, 0, (maxDepth * 80) / 2);
    }
}
