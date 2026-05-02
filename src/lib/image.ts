export async function generateImage(
  prompt: string, 
  apiKey: string, 
  apiImageUrl: string, 
  imageModel: string
) {
  if (!apiKey) {
    throw new Error("请先在设置中配置 API Key");
  }

  const response = await fetch(apiImageUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: imageModel || "Kwai-Kolors/Kolors",
      prompt: prompt.toLowerCase().includes("macro") || prompt.toLowerCase().includes("close-up") ? prompt : "Asian, Chinese, " + prompt,
      negative_prompt: "caucasian, european, western, white woman, blonde, (worst quality:2), (low quality:2), (normal quality:2), lowres, watermark, ugly, deformed, bad anatomy, bad hands, missing fingers, extra digit, fewer digits, mutated hands, poorly drawn hands, poorly drawn face, mutation, deformed limbs, floating limbs, disconnected limbs, malformed limbs, out of focus, blurry, cartoon, anime, 3d render, painting",
      image_size: "768x1024",
      batch_size: 1,
      num_inference_steps: 20,
      guidance_scale: 7.5
    })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || "图片生成失败");
  }

  const data = await response.json();
  if (data.images && data.images[0]?.url) {
    return data.images[0].url;
  }
  
  throw new Error("接口未返回图片链接");
}
