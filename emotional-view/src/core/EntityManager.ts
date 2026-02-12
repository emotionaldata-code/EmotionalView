import * as THREE from 'three';
import type { ElementData } from '../types';

export class EntityManager {
    private readonly group: THREE.Group;

    constructor(scene: THREE.Scene) {
        this.group = new THREE.Group();
        scene.add(this.group);
    }

    public get children() {
        return this.group.children;
    }

    public clear() {
        console.log(`Clearing ${this.group.children.length} objects...`);
        while (this.group.children.length > 0) {
            const obj = this.group.children[0] as THREE.Mesh;
            this.disposeNode(obj);
            this.group.remove(obj);
        }
    }

    private disposeNode(node: THREE.Object3D) {
        if (node instanceof THREE.Mesh || node instanceof THREE.LineSegments) {
            node.geometry.dispose();
            if (Array.isArray(node.material)) {
                node.material.forEach(m => m.dispose());
            } else {
                node.material.dispose();
            }
        }
        node.children.forEach(child => this.disposeNode(child));
    }

    public createElements(elements: ElementData[]) {
        this.clear();
        if (elements.length === 0) return 0;

        const bounds = this.calculateBounds(elements);
        const centerX = (bounds.minX + bounds.maxX) / 2;
        const centerY = (bounds.minY + bounds.maxY) / 2;

        elements.forEach(el => {
            const mesh = this.createElementMesh(el, centerX, centerY, bounds.maxDepth);
            this.group.add(mesh);
        });

        return bounds.maxDepth;
    }

    private calculateBounds(elements: ElementData[]) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, maxDepth = 0;
        elements.forEach(el => {
            minX = Math.min(minX, el.x);
            minY = Math.min(minY, el.y);
            maxX = Math.max(maxX, el.x + el.width);
            maxY = Math.max(maxY, el.y + el.height);
            maxDepth = Math.max(maxDepth, el.depth);
        });
        return { minX, minY, maxX, maxY, maxDepth };
    }

    private createElementMesh(el: ElementData, centerX: number, centerY: number, maxDepth: number): THREE.Mesh {
        const geometry = new THREE.PlaneGeometry(el.width, el.height);
        const hue = (el.depth / (maxDepth || 1)) * 0.8;
        const color = new THREE.Color().setHSL(hue, 0.7, 0.5);

        const material = new THREE.MeshPhongMaterial({
            color,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide,
            shininess: 100
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.userData = { id: el.id, tagName: el.tagName };
        mesh.position.set(
            (el.x + el.width / 2) - centerX,
            -((el.y + el.height / 2) - centerY),
            el.depth * 80
        );

        const wireframe = new THREE.LineSegments(
            new THREE.EdgesGeometry(geometry),
            new THREE.LineBasicMaterial({ color: 0xffffff, opacity: 0.2, transparent: true })
        );
        mesh.add(wireframe);

        return mesh;
    }
}
