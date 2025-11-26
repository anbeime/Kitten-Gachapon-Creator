import React, { useState, useRef, useEffect } from 'react';
import { HistoryItem } from './types';
import { generateKittenPrompt, generateKittenImage, generateKittenVideo } from './services/geminiService';
import { Button } from './components/Button';
import { StepCard } from './components/StepCard';

const App: React.FC = () => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [currentItem, setCurrentItem] = useState<HistoryItem | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const startNewCreation = async () => {
    setIsGenerating(true);
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      prompt: '',
      status: 'generating_prompt',
    };
    setCurrentItem(newItem);

    try {
      const prompt = await generateKittenPrompt();
      const updatedItem: HistoryItem = {
        ...newItem,
        prompt,
        status: 'ready_for_image',
      };
      setCurrentItem(updatedItem);
    } catch (error) {
      console.error(error);
      setCurrentItem({ ...newItem, status: 'failed', error: 'Failed to generate prompt.' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!currentItem || !currentItem.prompt) return;
    
    setIsGenerating(true);
    const updatedItem = { ...currentItem, status: 'generating_image' as const };
    setCurrentItem(updatedItem);

    try {
      const imageUrl = await generateKittenImage(currentItem.prompt);
      const readyItem: HistoryItem = {
        ...updatedItem,
        imageUrl,
        status: 'ready_for_video',
      };
      setCurrentItem(readyItem);
      // Add to history once we have an image
      addToHistory(readyItem);
    } catch (error) {
      console.error(error);
      setCurrentItem({ ...updatedItem, status: 'failed', error: 'Failed to generate image.' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!currentItem || !currentItem.imageUrl) return;

    setIsGenerating(true);
    const updatedItem = { ...currentItem, status: 'generating_video' as const };
    setCurrentItem(updatedItem);

    try {
      const videoUrl = await generateKittenVideo(currentItem.imageUrl, currentItem.prompt);
      const completeItem: HistoryItem = {
        ...updatedItem,
        videoUrl,
        status: 'complete',
      };
      setCurrentItem(completeItem);
      addToHistory(completeItem);
    } catch (error) {
      console.error(error);
      const failedItem: HistoryItem = { ...updatedItem, status: 'failed', error: error instanceof Error ? error.message : 'Video generation failed' };
      setCurrentItem(failedItem);
      alert(failedItem.error); // Simple alert for video errors (often billing/key related)
    } finally {
      setIsGenerating(false);
    }
  };

  const addToHistory = (item: HistoryItem) => {
    setHistory(prev => {
      const exists = prev.find(i => i.id === item.id);
      if (exists) {
        return prev.map(i => i.id === item.id ? item : i);
      }
      return [item, ...prev];
    });
  };

  const reset = () => {
    setCurrentItem(null);
  };

  // Auto-scroll to current item when it updates
  useEffect(() => {
    if (scrollRef.current) {
        scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [currentItem?.status]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6 md:p-12">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <header className="mb-12 text-center">
            <h1 className="text-4xl md:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-4 tracking-tight">
            Kitten Gachapon Creator
            </h1>
            <p className="text-gray-600 text-lg md:text-xl max-w-2xl mx-auto">
            Design hyper-realistic gachapon machines filled with adorable kittens using AI. 
            From prompt to video in three simple steps.
            </p>
        </header>

        {/* Main Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Panel: Creator */}
            <div className="lg:col-span-7 space-y-6">
                
                {/* Step 1: Prompt */}
                <StepCard 
                    title="1. Concept & Prompt" 
                    stepNumber={1} 
                    isActive={!currentItem || currentItem.status === 'generating_prompt' || currentItem.status === 'ready_for_image'}
                    isCompleted={!!currentItem?.prompt && currentItem.status !== 'generating_prompt'}
                >
                    <div className="space-y-4">
                        <p className="text-gray-600 text-sm">
                            Generate a unique, randomized prompt based on operator-view photorealism rules.
                        </p>
                        {!currentItem ? (
                             <Button 
                             onClick={startNewCreation} 
                             isLoading={isGenerating}
                             className="w-full h-12 text-lg"
                           >
                             ✨ Start New Gachapon
                           </Button>
                        ) : (
                            <div className="bg-gray-100 p-4 rounded-lg border border-gray-200">
                                <p className="text-gray-800 font-mono text-sm leading-relaxed whitespace-pre-wrap">
                                    {currentItem.prompt || "Generating detailed concept..."}
                                </p>
                            </div>
                        )}
                         {currentItem?.status === 'ready_for_image' && (
                             <div className="flex justify-end">
                                 <Button variant="ghost" onClick={reset} className="mr-2 text-sm">Cancel</Button>
                             </div>
                         )}
                    </div>
                </StepCard>

                {/* Step 2: Image */}
                <StepCard 
                    title="2. Visualization (8K Image)" 
                    stepNumber={2} 
                    isActive={currentItem?.status === 'ready_for_image' || currentItem?.status === 'generating_image'}
                    isCompleted={!!currentItem?.imageUrl}
                >
                    <div className="space-y-4">
                         <p className="text-gray-600 text-sm">
                            Render the high-fidelity 8K image of the kitten gachapon.
                        </p>
                        {currentItem?.status === 'ready_for_image' && (
                             <Button 
                             onClick={handleGenerateImage} 
                             isLoading={isGenerating}
                             className="w-full"
                             variant="secondary"
                           >
                             🎨 Generate Image
                           </Button>
                        )}
                        {currentItem?.imageUrl && (
                            <div className="relative rounded-lg overflow-hidden shadow-lg border border-gray-200 group">
                                <img src={currentItem.imageUrl} alt="Generated Gachapon" className="w-full h-auto object-cover" />
                                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all pointer-events-none" />
                            </div>
                        )}
                    </div>
                </StepCard>

                {/* Step 3: Video */}
                <StepCard 
                    title="3. Animation (Veo Video)" 
                    stepNumber={3} 
                    isActive={currentItem?.status === 'ready_for_video' || currentItem?.status === 'generating_video' || currentItem?.status === 'complete'}
                    isCompleted={!!currentItem?.videoUrl}
                >
                     <div className="space-y-4" ref={scrollRef}>
                        <p className="text-gray-600 text-sm">
                            Bring the scene to life using Veo. (Requires paid API Key selection).
                        </p>
                        {currentItem?.status === 'ready_for_video' && (
                             <Button 
                             onClick={handleGenerateVideo} 
                             isLoading={isGenerating}
                             className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white border-0"
                           >
                             🎬 Make it Move (Veo)
                           </Button>
                        )}
                        {currentItem?.videoUrl && (
                            <div className="rounded-lg overflow-hidden shadow-lg border border-gray-200 bg-black">
                                <video 
                                    src={currentItem.videoUrl} 
                                    controls 
                                    autoPlay 
                                    loop 
                                    className="w-full h-auto"
                                />
                            </div>
                        )}
                         {currentItem?.status === 'complete' && (
                             <div className="p-4 bg-green-50 text-green-800 rounded-lg flex items-center justify-between">
                                 <span>✨ Creation Complete!</span>
                                 <Button onClick={startNewCreation} variant="primary" className="text-sm px-3 py-1">Create Another</Button>
                             </div>
                         )}
                         {currentItem?.status === 'failed' && (
                            <div className="p-4 bg-red-50 text-red-800 rounded-lg">
                                <p>Error: {currentItem.error}</p>
                                <Button onClick={reset} variant="secondary" className="mt-2 text-sm">Reset</Button>
                            </div>
                         )}
                    </div>
                </StepCard>

            </div>

            {/* Right Panel: History / Gallery */}
            <div className="lg:col-span-5">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sticky top-8 max-h-[calc(100vh-4rem)] overflow-y-auto">
                    <h2 className="text-xl font-bold text-gray-800 mb-4">Collection Gallery</h2>
                    {history.length === 0 ? (
                        <div className="text-center py-12 text-gray-400">
                            <div className="text-4xl mb-2">🐱</div>
                            <p>No creations yet.</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {history.map((item) => (
                                <div key={item.id} className="border-b border-gray-100 pb-6 last:border-0 last:pb-0">
                                    <div className="flex gap-4">
                                        <div className="w-24 h-24 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
                                            {item.imageUrl ? (
                                                <img src={item.imageUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">No Img</div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                                    item.status === 'complete' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                                }`}>
                                                    {item.status === 'complete' ? 'Video Ready' : 'Draft'}
                                                </span>
                                                <span className="text-xs text-gray-400">
                                                    {new Date(item.timestamp).toLocaleTimeString()}
                                                </span>
                                            </div>
                                            <p className="text-xs text-gray-600 line-clamp-2 mb-2 font-mono">
                                                {item.prompt}
                                            </p>
                                            <div className="flex gap-2">
                                                {item.imageUrl && (
                                                     <a href={item.imageUrl} download={`gachapon-kitten-${item.id}.png`} className="text-xs text-blue-600 hover:underline">
                                                     Download Img
                                                 </a>
                                                )}
                                                {item.videoUrl && (
                                                    <a href={item.videoUrl} download={`gachapon-kitten-${item.id}.mp4`} className="text-xs text-pink-600 hover:underline">
                                                        Download Video
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default App;