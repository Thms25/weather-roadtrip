'use client'

import { useState, useEffect } from 'react'
import LocationSearch from '@/components/LocationSearch'
import WeatherCard from '@/components/WeatherCard'
import WeatherCharts from '@/components/WeatherCharts'
import { Location, WeatherData, getRoute, getWeather } from '@/lib/api'
import {
  MapPin,
  Navigation,
  Save,
  Trash2,
  History,
  BarChart2,
  List,
  Clock,
  Calendar,
  Sun,
  Moon,
} from 'lucide-react'
import clsx from 'clsx'

interface SavedTrip {
  id: string
  startLoc: Location
  endLoc: Location
  date: string
  startTime: string
  createdAt: number
}

export default function Home() {
  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>('dark')

  const [startLoc, setStartLoc] = useState<Location | null>(null)
  const [endLoc, setEndLoc] = useState<Location | null>(null)
  const [date, setDate] = useState<string>(
    new Date().toISOString().split('T')[0],
  )
  const [startTime, setStartTime] = useState<string>('09:00')

  const [loading, setLoading] = useState(false)
  const [itinerary, setItinerary] = useState<
    {
      weather: WeatherData
      type: 'start' | 'waypoint' | 'end'
      label?: string
    }[]
  >([])
  const [tripStats, setTripStats] = useState<{
    duration: string
    distance: string
  } | null>(null)

  const [savedTrips, setSavedTrips] = useState<SavedTrip[]>([])
  const [showSaved, setShowSaved] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'charts'>('list')

  // Load saved trips & theme on mount
  useEffect(() => {
    // Load Trips
    const saved = localStorage.getItem('roadtrip_saved_trips')
    if (saved) {
      try {
        setSavedTrips(JSON.parse(saved))
      } catch (e) {
        console.error('Failed to parse saved trips', e)
      }
    }

    // Load Theme
    const savedTheme = localStorage.getItem('roadtrip_theme') as
      | 'light'
      | 'dark'
      | null
    if (savedTheme) {
      setTheme(savedTheme)
    } else if (
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: light)').matches
    ) {
      setTheme('light')
    }
  }, [])

  // Apply Theme
  useEffect(() => {
    const root = window.document.documentElement
    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark')
    } else {
      root.removeAttribute('data-theme')
    }
    localStorage.setItem('roadtrip_theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'))
  }

  const saveTrip = () => {
    if (!startLoc || !endLoc) return

    const newTrip: SavedTrip = {
      id: crypto.randomUUID(),
      startLoc,
      endLoc,
      date,
      startTime,
      createdAt: Date.now(),
    }

    const updatedTrips = [newTrip, ...savedTrips]
    setSavedTrips(updatedTrips)
    localStorage.setItem('roadtrip_saved_trips', JSON.stringify(updatedTrips))
    alert('Trip saved!')
  }

  const deleteTrip = (id: string) => {
    const updatedTrips = savedTrips.filter(t => t.id !== id)
    setSavedTrips(updatedTrips)
    localStorage.setItem('roadtrip_saved_trips', JSON.stringify(updatedTrips))
  }

  const loadTrip = (trip: SavedTrip) => {
    setStartLoc(trip.startLoc)
    setEndLoc(trip.endLoc)
    setDate(trip.date)
    setStartTime(trip.startTime)
    setShowSaved(false)
  }

  const handlePlanTrip = async () => {
    if (!startLoc || !endLoc) return
    setLoading(true)
    setItinerary([])
    setTripStats(null)
    setViewMode('list')

    try {
      // 1. Get Route
      const route = await getRoute(startLoc, endLoc)
      if (!route) {
        alert('Could not find a route.')
        setLoading(false)
        return
      }

      // Format stats
      const hours = Math.floor(route.duration / 3600)
      const minutes = Math.floor((route.duration % 3600) / 60)
      setTripStats({
        duration: `${hours}h ${minutes}m`,
        distance: `${(route.distance / 1000).toFixed(1)} km`,
      })

      // 2. Sample Points & Calculate Times
      const totalDurationSecs = route.duration
      const numIntervals = Math.max(1, Math.ceil(totalDurationSecs / 3600))

      const pointsToSample = []
      const coords = route.coordinates

      // Start
      pointsToSample.push({
        lat: coords[0][1],
        lon: coords[0][0],
        timeOffset: 0,
        type: 'start',
        label: startLoc.display_name.split(',')[0],
      })

      // Waypoints
      for (let i = 1; i < numIntervals; i++) {
        const fraction = i / numIntervals
        const coordIndex = Math.floor(coords.length * fraction)

        pointsToSample.push({
          lat: coords[coordIndex][1],
          lon: coords[coordIndex][0],
          timeOffset: totalDurationSecs * fraction,
          type: 'waypoint',
          label: `Checkpoint ${i}`,
        })
      }

      // End
      pointsToSample.push({
        lat: coords[coords.length - 1][1],
        lon: coords[coords.length - 1][0],
        timeOffset: totalDurationSecs,
        type: 'end',
        label: endLoc.display_name.split(',')[0],
      })

      // 3. Fetch Weather for each point
      const startDateTime = new Date(`${date}T${startTime}:00`)

      const weatherPromises = pointsToSample.map(async pt => {
        const estimatedTime = new Date(
          startDateTime.getTime() + pt.timeOffset * 1000,
        )
        const weather = await getWeather(
          pt.lat,
          pt.lon,
          estimatedTime.toISOString(),
        )
        return {
          weather,
          type: pt.type as 'start' | 'waypoint' | 'end',
          label: pt.label,
        }
      })

      const results = await Promise.all(weatherPromises)

      const validResults = results.filter(r => r.weather !== null) as {
        weather: WeatherData
        type: 'start' | 'waypoint' | 'end'
        label?: string
      }[]

      setItinerary(validResults)
    } catch (error) {
      console.error(error)
      alert('Something went wrong planning the trip.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen pb-10 bg-background text-foreground transition-colors duration-300">
      {/* Header */}
      <header className="bg-card shadow-lg sticky top-0 z-20 border-b border-card-border transition-colors duration-300">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-primary flex items-center gap-2">
            <Navigation className="w-6 h-6" />
            RoadTrip Weather
          </h1>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2 text-muted hover:text-foreground transition-colors rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
              title={
                theme === 'dark'
                  ? 'Switch to Light Mode'
                  : 'Switch to Dark Mode'
              }
            >
              {theme === 'dark' ? (
                <Sun className="w-6 h-6" />
              ) : (
                <Moon className="w-6 h-6" />
              )}
            </button>
            <button
              onClick={() => setShowSaved(!showSaved)}
              className="p-2 text-muted hover:text-foreground transition-colors lg:hidden"
            >
              <History className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <div className="lg:grid lg:grid-cols-12 lg:gap-8">
          {/* LEFT SIDEBAR: Controls & Saved Trips */}
          <div className="lg:col-span-4 space-y-6">
            {/* Input Form */}
            <div className="bg-card rounded-2xl shadow-lg border border-card-border p-6 space-y-4 sticky top-24 transition-colors duration-300">
              <h2 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" /> Plan Your Trip
              </h2>

              <LocationSearch
                label="Start Location"
                onSelect={setStartLoc}
                initialValue={startLoc?.display_name.split(',')[0]}
              />

              <LocationSearch
                label="Destination"
                onSelect={setEndLoc}
                initialValue={endLoc?.display_name.split(',')[0]}
              />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-muted mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Date
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      className="w-full p-3 bg-input-bg border border-card-border text-foreground rounded-lg outline-none focus:ring-2 focus:ring-primary"
                      style={{ colorScheme: theme }}
                      value={date}
                      onChange={e => setDate(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-muted mb-1 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Start Time
                  </label>
                  <input
                    type="time"
                    className="w-full p-3 bg-input-bg border border-card-border text-foreground rounded-lg outline-none focus:ring-2 focus:ring-primary"
                    style={{ colorScheme: theme }}
                    value={startTime}
                    onChange={e => setStartTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handlePlanTrip}
                  disabled={!startLoc || !endLoc || loading}
                  className="flex-1 py-3 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Planning...
                    </>
                  ) : (
                    <>
                      <Navigation className="w-5 h-5" />
                      Plan Trip
                    </>
                  )}
                </button>

                {itinerary.length > 0 && (
                  <button
                    onClick={saveTrip}
                    className="px-4 py-3 bg-card-border hover:bg-primary/10 text-foreground font-bold rounded-xl transition-colors flex justify-center items-center"
                    title="Save Trip"
                  >
                    <Save className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>

            {/* Saved Trips (Desktop: Always visible or togglable, Mobile: Toggled via header) */}
            <div
              className={clsx(
                'bg-card rounded-2xl shadow-lg border border-card-border p-4 animate-in slide-in-from-top-4 transition-colors duration-300',
                showSaved ? 'block' : 'hidden lg:block',
              )}
            >
              <h2 className="text-lg font-bold mb-4 text-foreground flex items-center gap-2">
                <History className="w-5 h-5 text-muted" /> Saved Trips
              </h2>
              {savedTrips.length === 0 ? (
                <p className="text-muted text-sm">No saved trips yet.</p>
              ) : (
                <div className="space-y-3 max-h-60 overflow-y-auto custom-scrollbar">
                  {savedTrips.map(trip => (
                    <div
                      key={trip.id}
                      className="flex items-center justify-between bg-input-bg p-3 rounded-lg border border-card-border hover:border-primary/50 transition-colors group"
                    >
                      <div
                        className="flex-1 cursor-pointer"
                        onClick={() => loadTrip(trip)}
                      >
                        <div className="font-medium text-sm text-foreground group-hover:text-primary transition-colors">
                          {trip.startLoc.display_name.split(',')[0]}
                          <span className="text-muted mx-2">→</span>
                          {trip.endLoc.display_name.split(',')[0]}
                        </div>
                        <div className="text-xs text-muted mt-1">
                          {trip.date} at {trip.startTime}
                        </div>
                      </div>
                      <button
                        onClick={() => deleteTrip(trip.id)}
                        className="p-2 text-muted hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT CONTENT: Results */}
          <div className="lg:col-span-8 space-y-6 mt-6 lg:mt-0">
            {/* Trip Stats */}
            {tripStats && (
              <div className="bg-primary/10 p-6 rounded-2xl flex justify-between items-center text-foreground border border-primary/20 shadow-lg">
                <div className="text-center flex-1 border-r border-primary/20">
                  <p className="text-sm uppercase font-semibold text-muted mb-1">
                    Total Duration
                  </p>
                  <p className="text-3xl font-bold text-primary">
                    {tripStats.duration}
                  </p>
                </div>
                <div className="text-center flex-1">
                  <p className="text-sm uppercase font-semibold text-muted mb-1">
                    Total Distance
                  </p>
                  <p className="text-3xl font-bold text-primary">
                    {tripStats.distance}
                  </p>
                </div>
              </div>
            )}

            {/* View Toggle */}
            {itinerary.length > 0 && (
              <div className="flex bg-card border border-card-border p-1 rounded-xl w-full lg:w-fit transition-colors duration-300">
                <button
                  onClick={() => setViewMode('list')}
                  className={clsx(
                    'flex-1 lg:flex-none lg:px-6 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all',
                    viewMode === 'list'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-muted hover:text-foreground',
                  )}
                >
                  <List className="w-4 h-4" />
                  Timeline
                </button>
                <button
                  onClick={() => setViewMode('charts')}
                  className={clsx(
                    'flex-1 lg:flex-none lg:px-6 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all',
                    viewMode === 'charts'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-muted hover:text-foreground',
                  )}
                >
                  <BarChart2 className="w-4 h-4" />
                  Charts
                </button>
              </div>
            )}

            {/* Results Area */}
            {itinerary.length > 0 ? (
              <div className="min-h-[400px]">
                {viewMode === 'list' && (
                  <div className="space-y-0 relative pl-4 lg:pl-0">
                    {/* Vertical Line */}
                    <div className="absolute left-[2.25rem] lg:left-9 top-6 bottom-6 w-0.5 bg-card-border -z-10 transition-colors duration-300"></div>

                    {itinerary.map((item, index) => (
                      <div
                        key={index}
                        className="mb-4 last:mb-0 animate-in fade-in slide-in-from-bottom-4"
                        style={{ animationDelay: `${index * 100}ms` }}
                      >
                        <WeatherCard
                          data={item.weather}
                          locationLabel={item.label}
                          isStart={item.type === 'start'}
                          isEnd={item.type === 'end'}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {viewMode === 'charts' && (
                  <div className="animate-in fade-in zoom-in-95">
                    <WeatherCharts
                      itinerary={itinerary}
                      isDark={theme === 'dark'}
                    />
                  </div>
                )}
              </div>
            ) : (
              // Empty State / Placeholder
              !loading &&
              !tripStats && (
                <div className="hidden lg:flex h-full min-h-[400px] flex-col items-center justify-center text-muted border-2 border-dashed border-card-border rounded-2xl bg-card/50 transition-colors duration-300">
                  <MapPin className="w-16 h-16 mb-4 opacity-20" />
                  <p className="text-lg">
                    Select start and end locations to see the forecast
                  </p>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
