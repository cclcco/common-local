'use client'
import { createClient } from '@/lib/supabase'

export default function TestUpload() {
  const supabase = createClient()

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const { data, error } = await supabase.storage
      .from('media')
      .upload(`test/${file.name}`, file)

    if (error) {
      console.error('Upload failed:', error.message)
      alert('Failed: ' + error.message)
    } else {
      console.log('Upload success:', data)
      alert('Success! Check your Supabase Storage dashboard.')
    }
  }

  return (
    <div style={{ padding: 40 }}>
      <h1>Storage Test</h1>
      <input type="file" accept="image/*" onChange={handleUpload} />
    </div>
  )
}