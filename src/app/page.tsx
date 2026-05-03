"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-950 via-indigo-900 to-indigo-950 px-4">
      <div className="w-full max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-4">
            भोज
          </h1>
          <p className="text-xl text-indigo-300 mb-2">
            Restaurant Management System
          </p>
          <p className="text-indigo-400">
            Manage orders, tables, and billing with ease
          </p>
        </div>

        {/* Main Content */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Login Card */}
          <Card className="bg-indigo-900 border-indigo-800 hover:border-indigo-700 transition-colors">
            <CardHeader>
              <CardTitle className="text-white">Existing Restaurant</CardTitle>
              <CardDescription className="text-indigo-400">
                Login to your restaurant account
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-indigo-300 mb-6">
                Access your restaurant dashboard, manage orders, tables, and
                billing.
              </p>
              <Link href="/auth/login" className="w-full">
                <Button className="w-full bg-indigo-600 hover:bg-indigo-700">
                  Login to Bhoj
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Setup Card */}
          <Card className="bg-indigo-900 border-indigo-800 hover:border-indigo-700 transition-colors">
            <CardHeader>
              <CardTitle className="text-white">New Restaurant</CardTitle>
              <CardDescription className="text-indigo-400">
                Set up your restaurant in minutes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-indigo-300 mb-6">
                Create your restaurant profile, configure settings, and start
                managing orders immediately.
              </p>
              <Link href="/setup/restaurant" className="w-full">
                <Button
                  className="w-full bg-emerald-600 hover:bg-emerald-700"
                  variant="default"
                >
                  Setup New Restaurant
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Features */}
        <div className="bg-indigo-900 border border-indigo-800 rounded-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-white mb-6">Key Features</h2>
          <div className="grid md:grid-cols-4 gap-6">
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">
                📋 Orders
              </h3>
              <p className="text-indigo-400 text-sm">
                Manage dine-in, takeaway, and delivery orders in one place.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">
                🪑 Tables
              </h3>
              <p className="text-indigo-400 text-sm">
                Track table status across multiple sections in real-time.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">
                💳 Billing
              </h3>
              <p className="text-indigo-400 text-sm">
                Generate bills, handle payments, and track revenue.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">
                👥 Staff
              </h3>
              <p className="text-indigo-400 text-sm">
                Manage users with different roles and permissions.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-slate-400 text-sm">
          <p>
            © 2026 Bhoj - Restaurant Management System. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
