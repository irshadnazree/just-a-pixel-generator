> [!WARNING]
> **This project is sunset and archived.** `just-a-pixel-generator` is no longer maintained. Please use its successor, **just pixel things**:
> - **Live app:** https://pixel.ruxera.com
> - **Repository:** https://github.com/irshadnazree/just-pixel-things

# Just a Pixel Generator

A lightweight, web-based pixel art and sprite creation tool built with React and TypeScript. Create pixel-perfect graphics with an intuitive grid-based canvas system.

## Features

- **Grid-based Canvas**: Pixel-perfect placement with snap-to-grid functionality
- **Shape Tools**: Create and edit rectangular shapes with real-time rendering
- **Interactive Controls**: 
  - Pan: Hold Space + drag, mouse wheel drag, or middle mouse button
  - Zoom: Ctrl/Cmd + mouse wheel (0.1x to 8x magnification)
  - Select: Click shapes to select with visual feedback
  - Resize: Modify dimensions via properties panel
  - Delete: Remove selected shapes with Delete/Backspace key
- **Properties Panel**: Live editing of shape dimensions with center-preserving resize
- **Keyboard Shortcuts**: Space (pan), Escape (cancel), Delete (remove)
- **Theme Support**: Dark/light mode with automatic detection
- **Accessibility**: Semantic HTML, ARIA attributes, and keyboard navigation

## Tech Stack

- **React 19** with TypeScript
- **TanStack Router** for file-based routing
- **Zustand** for lightweight state management
- **Tailwind CSS** for utility-first styling

## Getting Started

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Build for production
pnpm build

# Deploy to Cloudflare Workers
pnpm deploy
```

## Development

```bash
# Run tests
pnpm test

# Preview production build
pnpm preview

# Check code quality
pnpm dlx ultracite check

# Fix code formatting
pnpm dlx ultracite fix
```

## Usage

1. **Creating Shapes**: Click and drag on the canvas to create rectangular shapes
2. **Selecting Shapes**: Click on any shape to select it (shows dashed outline)
3. **Moving Shapes**: Drag selected shapes to reposition them
4. **Resizing Shapes**: Use the properties panel to adjust width/height in blocks
5. **Canvas Navigation**: 
   - Pan around the canvas using Space + drag
   - Zoom in/out with Ctrl/Cmd + mouse wheel
6. **Deleting Shapes**: Select a shape and press Delete or Backspace

## Architecture

The application follows a modular architecture:

- **Canvas System**: Handles rendering and interaction logic in `src/lib/canvas/`
- **State Management**: Centralized store using Zustand for shapes, camera, and UI state
- **Components**: Modular React components in `src/components/`
- **Geometry Utilities**: Mathematical functions for coordinate transformations

## Deployment

This project is configured for deployment on Cloudflare Workers. The build process creates optimized bundles ready for edge computing.

## License

MIT License - Feel free to use this project for your own pixel art creation needs!