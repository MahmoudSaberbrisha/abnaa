export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      academy_attendance: {
        Row: {
          arrival_notes: string | null
          arrival_status: string | null
          arrival_time: string | null
          bus_driver: string | null
          bus_notes: string | null
          bus_status: string | null
          bus_time: string | null
          classification: string | null
          created_at: string
          date: string
          id: string
          id_number: string | null
          received_by: string | null
          route_id: string | null
          route_name: string | null
          student_name: string
          supervisor: string | null
          trip_id: string | null
        }
        Insert: {
          arrival_notes?: string | null
          arrival_status?: string | null
          arrival_time?: string | null
          bus_driver?: string | null
          bus_notes?: string | null
          bus_status?: string | null
          bus_time?: string | null
          classification?: string | null
          created_at?: string
          date?: string
          id?: string
          id_number?: string | null
          received_by?: string | null
          route_id?: string | null
          route_name?: string | null
          student_name: string
          supervisor?: string | null
          trip_id?: string | null
        }
        Update: {
          arrival_notes?: string | null
          arrival_status?: string | null
          arrival_time?: string | null
          bus_driver?: string | null
          bus_notes?: string | null
          bus_status?: string | null
          bus_time?: string | null
          classification?: string | null
          created_at?: string
          date?: string
          id?: string
          id_number?: string | null
          received_by?: string | null
          route_id?: string | null
          route_name?: string | null
          student_name?: string
          supervisor?: string | null
          trip_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "academy_attendance_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "academy_routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academy_attendance_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "academy_daily_trips"
            referencedColumns: ["id"]
          },
        ]
      }
      academy_daily_trips: {
        Row: {
          absent_students: Json | null
          academy: string | null
          arrival_time: string | null
          created_at: string
          date: string
          departure_time: string | null
          distance_km: number | null
          driver: string | null
          id: string
          notes: string | null
          odometer_end: number | null
          odometer_start: number | null
          on_time_status: string | null
          period: string | null
          review_status: string | null
          reviewed_by: string | null
          route_id: string | null
          route_name: string | null
          status: string | null
          students_boarded: number | null
          students_expected: number | null
          trip_type: string | null
          vehicle: string | null
        }
        Insert: {
          absent_students?: Json | null
          academy?: string | null
          arrival_time?: string | null
          created_at?: string
          date?: string
          departure_time?: string | null
          distance_km?: number | null
          driver?: string | null
          id?: string
          notes?: string | null
          odometer_end?: number | null
          odometer_start?: number | null
          on_time_status?: string | null
          period?: string | null
          review_status?: string | null
          reviewed_by?: string | null
          route_id?: string | null
          route_name?: string | null
          status?: string | null
          students_boarded?: number | null
          students_expected?: number | null
          trip_type?: string | null
          vehicle?: string | null
        }
        Update: {
          absent_students?: Json | null
          academy?: string | null
          arrival_time?: string | null
          created_at?: string
          date?: string
          departure_time?: string | null
          distance_km?: number | null
          driver?: string | null
          id?: string
          notes?: string | null
          odometer_end?: number | null
          odometer_start?: number | null
          on_time_status?: string | null
          period?: string | null
          review_status?: string | null
          reviewed_by?: string | null
          route_id?: string | null
          route_name?: string | null
          status?: string | null
          students_boarded?: number | null
          students_expected?: number | null
          trip_type?: string | null
          vehicle?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "academy_daily_trips_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "academy_routes"
            referencedColumns: ["id"]
          },
        ]
      }
      academy_meal_deliveries: {
        Row: {
          academy: string
          created_at: string
          date: string
          delivery_time: string | null
          expected_qty: number | null
          expected_time: string | null
          haccp_compliant: boolean | null
          id: string
          inspector: string | null
          items: string | null
          meal_type: string | null
          notes: string | null
          packaging: string | null
          quality_check: string | null
          received_by: string | null
          received_qty: number | null
          status: string | null
          supplier: string | null
          temperature: string | null
          updated_at: string
          workflow_stage: string | null
        }
        Insert: {
          academy?: string
          created_at?: string
          date?: string
          delivery_time?: string | null
          expected_qty?: number | null
          expected_time?: string | null
          haccp_compliant?: boolean | null
          id?: string
          inspector?: string | null
          items?: string | null
          meal_type?: string | null
          notes?: string | null
          packaging?: string | null
          quality_check?: string | null
          received_by?: string | null
          received_qty?: number | null
          status?: string | null
          supplier?: string | null
          temperature?: string | null
          updated_at?: string
          workflow_stage?: string | null
        }
        Update: {
          academy?: string
          created_at?: string
          date?: string
          delivery_time?: string | null
          expected_qty?: number | null
          expected_time?: string | null
          haccp_compliant?: boolean | null
          id?: string
          inspector?: string | null
          items?: string | null
          meal_type?: string | null
          notes?: string | null
          packaging?: string | null
          quality_check?: string | null
          received_by?: string | null
          received_qty?: number | null
          status?: string | null
          supplier?: string | null
          temperature?: string | null
          updated_at?: string
          workflow_stage?: string | null
        }
        Relationships: []
      }
      academy_meal_dispensing: {
        Row: {
          academy: string
          classes: Json | null
          coverage_percent: number | null
          created_at: string
          date: string
          id: string
          meal_type: string | null
          notes: string | null
          prepared_by: string | null
          status: string | null
          supervised_by: string | null
          total_dispensed: number | null
          total_remaining: number | null
          total_students: number | null
          updated_at: string
          workflow_step: number | null
        }
        Insert: {
          academy?: string
          classes?: Json | null
          coverage_percent?: number | null
          created_at?: string
          date?: string
          id?: string
          meal_type?: string | null
          notes?: string | null
          prepared_by?: string | null
          status?: string | null
          supervised_by?: string | null
          total_dispensed?: number | null
          total_remaining?: number | null
          total_students?: number | null
          updated_at?: string
          workflow_step?: number | null
        }
        Update: {
          academy?: string
          classes?: Json | null
          coverage_percent?: number | null
          created_at?: string
          date?: string
          id?: string
          meal_type?: string | null
          notes?: string | null
          prepared_by?: string | null
          status?: string | null
          supervised_by?: string | null
          total_dispensed?: number | null
          total_remaining?: number | null
          total_students?: number | null
          updated_at?: string
          workflow_step?: number | null
        }
        Relationships: []
      }
      academy_meal_invoices: {
        Row: {
          academies: string[] | null
          approval_date: string | null
          created_at: string
          grand_total: number | null
          id: string
          invoice_number: string
          notes: string | null
          period_from: string | null
          period_to: string | null
          status: string | null
          submission_date: string | null
          supplier: string | null
          total_amount: number | null
          total_days: number | null
          total_meals: number | null
          unit_price: number | null
          updated_at: string
          vat_amount: number | null
        }
        Insert: {
          academies?: string[] | null
          approval_date?: string | null
          created_at?: string
          grand_total?: number | null
          id?: string
          invoice_number?: string
          notes?: string | null
          period_from?: string | null
          period_to?: string | null
          status?: string | null
          submission_date?: string | null
          supplier?: string | null
          total_amount?: number | null
          total_days?: number | null
          total_meals?: number | null
          unit_price?: number | null
          updated_at?: string
          vat_amount?: number | null
        }
        Update: {
          academies?: string[] | null
          approval_date?: string | null
          created_at?: string
          grand_total?: number | null
          id?: string
          invoice_number?: string
          notes?: string | null
          period_from?: string | null
          period_to?: string | null
          status?: string | null
          submission_date?: string | null
          supplier?: string | null
          total_amount?: number | null
          total_days?: number | null
          total_meals?: number | null
          unit_price?: number | null
          updated_at?: string
          vat_amount?: number | null
        }
        Relationships: []
      }
      academy_meal_needs: {
        Row: {
          academy: string
          approved_by: string | null
          created_at: string
          date: string
          id: string
          meal_description: string | null
          meal_type: string | null
          notes: string | null
          request_number: string
          requested_by: string | null
          reserve_percent: number | null
          status: string | null
          students_count: number | null
          supplier: string | null
          total_quantity: number | null
          updated_at: string
        }
        Insert: {
          academy?: string
          approved_by?: string | null
          created_at?: string
          date?: string
          id?: string
          meal_description?: string | null
          meal_type?: string | null
          notes?: string | null
          request_number?: string
          requested_by?: string | null
          reserve_percent?: number | null
          status?: string | null
          students_count?: number | null
          supplier?: string | null
          total_quantity?: number | null
          updated_at?: string
        }
        Update: {
          academy?: string
          approved_by?: string | null
          created_at?: string
          date?: string
          id?: string
          meal_description?: string | null
          meal_type?: string | null
          notes?: string | null
          request_number?: string
          requested_by?: string | null
          reserve_percent?: number | null
          status?: string | null
          students_count?: number | null
          supplier?: string | null
          total_quantity?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      academy_meal_tickets: {
        Row: {
          academy: string | null
          assignee: string | null
          category: string | null
          corrective_action: string | null
          created_at: string
          description: string | null
          escalation_level: number | null
          id: string
          meal_date: string | null
          notes: string | null
          priority: string | null
          reporter: string | null
          resolution_time: string | null
          resolved_at: string | null
          response_time: string | null
          sla_hours: number | null
          status: string | null
          supplier: string | null
          ticket_number: string
          ticket_type: string | null
          title: string
          updated_at: string
        }
        Insert: {
          academy?: string | null
          assignee?: string | null
          category?: string | null
          corrective_action?: string | null
          created_at?: string
          description?: string | null
          escalation_level?: number | null
          id?: string
          meal_date?: string | null
          notes?: string | null
          priority?: string | null
          reporter?: string | null
          resolution_time?: string | null
          resolved_at?: string | null
          response_time?: string | null
          sla_hours?: number | null
          status?: string | null
          supplier?: string | null
          ticket_number?: string
          ticket_type?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          academy?: string | null
          assignee?: string | null
          category?: string | null
          corrective_action?: string | null
          created_at?: string
          description?: string | null
          escalation_level?: number | null
          id?: string
          meal_date?: string | null
          notes?: string | null
          priority?: string | null
          reporter?: string | null
          resolution_time?: string | null
          resolved_at?: string | null
          response_time?: string | null
          sla_hours?: number | null
          status?: string | null
          supplier?: string | null
          ticket_number?: string
          ticket_type?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      academy_prizes_audit: {
        Row: {
          academy: string | null
          approval_date: string | null
          approved_by: string | null
          audit_date: string | null
          audit_number: string
          audit_type: string | null
          auditor: string | null
          created_at: string | null
          id: string
          items: Json | null
          notes: string | null
          status: string | null
          total_actual_qty: number | null
          total_system_qty: number | null
          updated_at: string | null
          variance: number | null
        }
        Insert: {
          academy?: string | null
          approval_date?: string | null
          approved_by?: string | null
          audit_date?: string | null
          audit_number: string
          audit_type?: string | null
          auditor?: string | null
          created_at?: string | null
          id?: string
          items?: Json | null
          notes?: string | null
          status?: string | null
          total_actual_qty?: number | null
          total_system_qty?: number | null
          updated_at?: string | null
          variance?: number | null
        }
        Update: {
          academy?: string | null
          approval_date?: string | null
          approved_by?: string | null
          audit_date?: string | null
          audit_number?: string
          audit_type?: string | null
          auditor?: string | null
          created_at?: string | null
          id?: string
          items?: Json | null
          notes?: string | null
          status?: string | null
          total_actual_qty?: number | null
          total_system_qty?: number | null
          updated_at?: string | null
          variance?: number | null
        }
        Relationships: []
      }
      academy_prizes_dispensing: {
        Row: {
          academy: string
          approval_date: string | null
          approved_by: string | null
          attachments: Json | null
          beneficiaries_count: number | null
          created_at: string | null
          dispensed_by: string | null
          dispensing_date: string | null
          dispensing_number: string
          id: string
          items: Json | null
          notes: string | null
          occasion: string | null
          requested_by: string | null
          status: string | null
          total_quantity: number | null
          updated_at: string | null
        }
        Insert: {
          academy: string
          approval_date?: string | null
          approved_by?: string | null
          attachments?: Json | null
          beneficiaries_count?: number | null
          created_at?: string | null
          dispensed_by?: string | null
          dispensing_date?: string | null
          dispensing_number: string
          id?: string
          items?: Json | null
          notes?: string | null
          occasion?: string | null
          requested_by?: string | null
          status?: string | null
          total_quantity?: number | null
          updated_at?: string | null
        }
        Update: {
          academy?: string
          approval_date?: string | null
          approved_by?: string | null
          attachments?: Json | null
          beneficiaries_count?: number | null
          created_at?: string | null
          dispensed_by?: string | null
          dispensing_date?: string | null
          dispensing_number?: string
          id?: string
          items?: Json | null
          notes?: string | null
          occasion?: string | null
          requested_by?: string | null
          status?: string | null
          total_quantity?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      academy_prizes_inventory: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          id: string
          image_url: string | null
          item_code: string
          item_name: string
          max_quantity: number | null
          min_quantity: number | null
          notes: string | null
          status: string | null
          storage_location: string | null
          supplier: string | null
          total_quantity: number | null
          unit: string | null
          unit_cost: number | null
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          item_code: string
          item_name: string
          max_quantity?: number | null
          min_quantity?: number | null
          notes?: string | null
          status?: string | null
          storage_location?: string | null
          supplier?: string | null
          total_quantity?: number | null
          unit?: string | null
          unit_cost?: number | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          item_code?: string
          item_name?: string
          max_quantity?: number | null
          min_quantity?: number | null
          notes?: string | null
          status?: string | null
          storage_location?: string | null
          supplier?: string | null
          total_quantity?: number | null
          unit?: string | null
          unit_cost?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      academy_prizes_receipts: {
        Row: {
          academy: string | null
          approval_date: string | null
          approved_by: string | null
          attachments: Json | null
          created_at: string | null
          id: string
          items: Json | null
          notes: string | null
          receipt_date: string | null
          receipt_number: string
          received_by: string | null
          source: string | null
          status: string | null
          supplier: string | null
          total_cost: number | null
          total_quantity: number | null
          updated_at: string | null
        }
        Insert: {
          academy?: string | null
          approval_date?: string | null
          approved_by?: string | null
          attachments?: Json | null
          created_at?: string | null
          id?: string
          items?: Json | null
          notes?: string | null
          receipt_date?: string | null
          receipt_number: string
          received_by?: string | null
          source?: string | null
          status?: string | null
          supplier?: string | null
          total_cost?: number | null
          total_quantity?: number | null
          updated_at?: string | null
        }
        Update: {
          academy?: string | null
          approval_date?: string | null
          approved_by?: string | null
          attachments?: Json | null
          created_at?: string | null
          id?: string
          items?: Json | null
          notes?: string | null
          receipt_date?: string | null
          receipt_number?: string
          received_by?: string | null
          source?: string | null
          status?: string | null
          supplier?: string | null
          total_cost?: number | null
          total_quantity?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      academy_routes: {
        Row: {
          academy: string
          company_name: string | null
          contract_number: string | null
          created_at: string
          distance_km: number | null
          driver: string | null
          driver_phone: string | null
          end_time: string | null
          estimated_duration: number | null
          id: string
          is_active: boolean | null
          notes: string | null
          pickup_stops: Json | null
          price_per_trip: number | null
          route_name: string
          start_time: string | null
          status: string | null
          supervisor: string | null
          supervisor_phone: string | null
          total_students: number | null
          updated_at: string
          vehicle: string | null
          vehicle_plate: string | null
        }
        Insert: {
          academy?: string
          company_name?: string | null
          contract_number?: string | null
          created_at?: string
          distance_km?: number | null
          driver?: string | null
          driver_phone?: string | null
          end_time?: string | null
          estimated_duration?: number | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          pickup_stops?: Json | null
          price_per_trip?: number | null
          route_name: string
          start_time?: string | null
          status?: string | null
          supervisor?: string | null
          supervisor_phone?: string | null
          total_students?: number | null
          updated_at?: string
          vehicle?: string | null
          vehicle_plate?: string | null
        }
        Update: {
          academy?: string
          company_name?: string | null
          contract_number?: string | null
          created_at?: string
          distance_km?: number | null
          driver?: string | null
          driver_phone?: string | null
          end_time?: string | null
          estimated_duration?: number | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          pickup_stops?: Json | null
          price_per_trip?: number | null
          route_name?: string
          start_time?: string | null
          status?: string | null
          supervisor?: string | null
          supervisor_phone?: string | null
          total_students?: number | null
          updated_at?: string
          vehicle?: string | null
          vehicle_plate?: string | null
        }
        Relationships: []
      }
      academy_student_links: {
        Row: {
          bus_id: string | null
          bus_name: string | null
          classification: string | null
          created_at: string
          education_level: string | null
          grade: string | null
          id: string
          id_number: string | null
          neighborhood: string | null
          parent_phone: string | null
          pickup_stop: string | null
          route_id: string | null
          route_name: string | null
          status: string | null
          student_name: string
          updated_at: string
        }
        Insert: {
          bus_id?: string | null
          bus_name?: string | null
          classification?: string | null
          created_at?: string
          education_level?: string | null
          grade?: string | null
          id?: string
          id_number?: string | null
          neighborhood?: string | null
          parent_phone?: string | null
          pickup_stop?: string | null
          route_id?: string | null
          route_name?: string | null
          status?: string | null
          student_name: string
          updated_at?: string
        }
        Update: {
          bus_id?: string | null
          bus_name?: string | null
          classification?: string | null
          created_at?: string
          education_level?: string | null
          grade?: string | null
          id?: string
          id_number?: string | null
          neighborhood?: string | null
          parent_phone?: string | null
          pickup_stop?: string | null
          route_id?: string | null
          route_name?: string | null
          status?: string | null
          student_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "academy_student_links_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "academy_routes"
            referencedColumns: ["id"]
          },
        ]
      }
      academy_transport_invoices: {
        Row: {
          approval_date: string | null
          claim_status: string | null
          company_name: string | null
          created_at: string
          grand_total: number | null
          id: string
          invoice_number: string
          notes: string | null
          payment_date: string | null
          period_from: string | null
          period_to: string | null
          routes: string[] | null
          status: string | null
          submission_date: string | null
          total_amount: number | null
          total_students: number | null
          total_trips: number | null
          unit_price: number | null
          updated_at: string
          vat_amount: number | null
        }
        Insert: {
          approval_date?: string | null
          claim_status?: string | null
          company_name?: string | null
          created_at?: string
          grand_total?: number | null
          id?: string
          invoice_number?: string
          notes?: string | null
          payment_date?: string | null
          period_from?: string | null
          period_to?: string | null
          routes?: string[] | null
          status?: string | null
          submission_date?: string | null
          total_amount?: number | null
          total_students?: number | null
          total_trips?: number | null
          unit_price?: number | null
          updated_at?: string
          vat_amount?: number | null
        }
        Update: {
          approval_date?: string | null
          claim_status?: string | null
          company_name?: string | null
          created_at?: string
          grand_total?: number | null
          id?: string
          invoice_number?: string
          notes?: string | null
          payment_date?: string | null
          period_from?: string | null
          period_to?: string | null
          routes?: string[] | null
          status?: string | null
          submission_date?: string | null
          total_amount?: number | null
          total_students?: number | null
          total_trips?: number | null
          unit_price?: number | null
          updated_at?: string
          vat_amount?: number | null
        }
        Relationships: []
      }
      academy_transport_tickets: {
        Row: {
          academy: string | null
          assignee: string | null
          category: string | null
          corrective_action: string | null
          created_at: string
          description: string | null
          escalation_level: number | null
          id: string
          notes: string | null
          priority: string | null
          reporter: string | null
          resolution_time: string | null
          resolved_at: string | null
          response_time: string | null
          route_name: string | null
          sla_hours: number | null
          status: string | null
          ticket_number: string
          title: string
          updated_at: string
        }
        Insert: {
          academy?: string | null
          assignee?: string | null
          category?: string | null
          corrective_action?: string | null
          created_at?: string
          description?: string | null
          escalation_level?: number | null
          id?: string
          notes?: string | null
          priority?: string | null
          reporter?: string | null
          resolution_time?: string | null
          resolved_at?: string | null
          response_time?: string | null
          route_name?: string | null
          sla_hours?: number | null
          status?: string | null
          ticket_number?: string
          title: string
          updated_at?: string
        }
        Update: {
          academy?: string | null
          assignee?: string | null
          category?: string | null
          corrective_action?: string | null
          created_at?: string
          description?: string | null
          escalation_level?: number | null
          id?: string
          notes?: string | null
          priority?: string | null
          reporter?: string | null
          resolution_time?: string | null
          resolved_at?: string | null
          response_time?: string | null
          route_name?: string | null
          sla_hours?: number | null
          status?: string | null
          ticket_number?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      academy_visitors: {
        Row: {
          academy: string | null
          approval_stage: string | null
          approved_by: string | null
          badge_number: string | null
          created_at: string
          date: string
          entry_time: string | null
          exit_time: string | null
          host_name: string | null
          host_title: string | null
          id: string
          id_number: string | null
          notes: string | null
          organization: string | null
          phone: string | null
          purpose: string | null
          status: string | null
          updated_at: string
          vehicle_plate: string | null
          visitor_name: string
        }
        Insert: {
          academy?: string | null
          approval_stage?: string | null
          approved_by?: string | null
          badge_number?: string | null
          created_at?: string
          date?: string
          entry_time?: string | null
          exit_time?: string | null
          host_name?: string | null
          host_title?: string | null
          id?: string
          id_number?: string | null
          notes?: string | null
          organization?: string | null
          phone?: string | null
          purpose?: string | null
          status?: string | null
          updated_at?: string
          vehicle_plate?: string | null
          visitor_name: string
        }
        Update: {
          academy?: string | null
          approval_stage?: string | null
          approved_by?: string | null
          badge_number?: string | null
          created_at?: string
          date?: string
          entry_time?: string | null
          exit_time?: string | null
          host_name?: string | null
          host_title?: string | null
          id?: string
          id_number?: string | null
          notes?: string | null
          organization?: string | null
          phone?: string | null
          purpose?: string | null
          status?: string | null
          updated_at?: string
          vehicle_plate?: string | null
          visitor_name?: string
        }
        Relationships: []
      }
      after_hours_access: {
        Row: {
          access_date: string | null
          actual_entry: string | null
          actual_exit: string | null
          approved_at: string | null
          approved_by: string | null
          companions: Json | null
          created_at: string
          department: string | null
          employee_id: string | null
          employee_name: string
          equipment: Json | null
          expected_entry: string | null
          expected_exit: string | null
          facility: string | null
          id: string
          notes: string | null
          purpose: string | null
          request_number: string | null
          security_guard: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          access_date?: string | null
          actual_entry?: string | null
          actual_exit?: string | null
          approved_at?: string | null
          approved_by?: string | null
          companions?: Json | null
          created_at?: string
          department?: string | null
          employee_id?: string | null
          employee_name: string
          equipment?: Json | null
          expected_entry?: string | null
          expected_exit?: string | null
          facility?: string | null
          id?: string
          notes?: string | null
          purpose?: string | null
          request_number?: string | null
          security_guard?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          access_date?: string | null
          actual_entry?: string | null
          actual_exit?: string | null
          approved_at?: string | null
          approved_by?: string | null
          companions?: Json | null
          created_at?: string
          department?: string | null
          employee_id?: string | null
          employee_name?: string
          equipment?: Json | null
          expected_entry?: string | null
          expected_exit?: string | null
          facility?: string | null
          id?: string
          notes?: string | null
          purpose?: string | null
          request_number?: string | null
          security_guard?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          custom_forms: Json | null
          form_codes: Json | null
          form_order: Json | null
          id: string
          updated_at: string
        }
        Insert: {
          custom_forms?: Json | null
          form_codes?: Json | null
          form_order?: Json | null
          id?: string
          updated_at?: string
        }
        Update: {
          custom_forms?: Json | null
          form_codes?: Json | null
          form_order?: Json | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      asset_acquisitions: {
        Row: {
          actual_cost: number | null
          approval_date: string | null
          approved_by: string | null
          attachments: Json | null
          category: string | null
          created_at: string
          created_by: string | null
          delivery_date: string | null
          description: string | null
          estimated_cost: number | null
          id: string
          linked_asset_id: string | null
          notes: string | null
          priority: string | null
          quantity: number | null
          request_number: string
          requested_by: string | null
          requested_date: string | null
          status: string
          title: string
          updated_at: string
          vendor: string | null
        }
        Insert: {
          actual_cost?: number | null
          approval_date?: string | null
          approved_by?: string | null
          attachments?: Json | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          delivery_date?: string | null
          description?: string | null
          estimated_cost?: number | null
          id?: string
          linked_asset_id?: string | null
          notes?: string | null
          priority?: string | null
          quantity?: number | null
          request_number: string
          requested_by?: string | null
          requested_date?: string | null
          status?: string
          title: string
          updated_at?: string
          vendor?: string | null
        }
        Update: {
          actual_cost?: number | null
          approval_date?: string | null
          approved_by?: string | null
          attachments?: Json | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          delivery_date?: string | null
          description?: string | null
          estimated_cost?: number | null
          id?: string
          linked_asset_id?: string | null
          notes?: string | null
          priority?: string | null
          quantity?: number | null
          request_number?: string
          requested_by?: string | null
          requested_date?: string | null
          status?: string
          title?: string
          updated_at?: string
          vendor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_acquisitions_linked_asset_id_fkey"
            columns: ["linked_asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_disposals: {
        Row: {
          approval_date: string | null
          approval_status: string | null
          approved_by: string | null
          asset_id: string
          attachments: Json | null
          book_value: number | null
          buyer: string | null
          created_at: string
          created_by: string | null
          disposal_date: string
          disposal_type: string
          disposal_value: number | null
          gain_loss: number | null
          id: string
          notes: string | null
          reason: string | null
          updated_at: string
        }
        Insert: {
          approval_date?: string | null
          approval_status?: string | null
          approved_by?: string | null
          asset_id: string
          attachments?: Json | null
          book_value?: number | null
          buyer?: string | null
          created_at?: string
          created_by?: string | null
          disposal_date?: string
          disposal_type?: string
          disposal_value?: number | null
          gain_loss?: number | null
          id?: string
          notes?: string | null
          reason?: string | null
          updated_at?: string
        }
        Update: {
          approval_date?: string | null
          approval_status?: string | null
          approved_by?: string | null
          asset_id?: string
          attachments?: Json | null
          book_value?: number | null
          buyer?: string | null
          created_at?: string
          created_by?: string | null
          disposal_date?: string
          disposal_type?: string
          disposal_value?: number | null
          gain_loss?: number | null
          id?: string
          notes?: string | null
          reason?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_disposals_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_insurance: {
        Row: {
          asset_id: string | null
          beneficiary: string | null
          coverage_amount: number | null
          coverage_details: string | null
          created_at: string
          end_date: string
          id: string
          insurance_type: string
          notes: string | null
          policy_number: string
          premium_amount: number | null
          provider: string
          start_date: string
          status: string
          updated_at: string
        }
        Insert: {
          asset_id?: string | null
          beneficiary?: string | null
          coverage_amount?: number | null
          coverage_details?: string | null
          created_at?: string
          end_date: string
          id?: string
          insurance_type?: string
          notes?: string | null
          policy_number: string
          premium_amount?: number | null
          provider: string
          start_date: string
          status?: string
          updated_at?: string
        }
        Update: {
          asset_id?: string | null
          beneficiary?: string | null
          coverage_amount?: number | null
          coverage_details?: string | null
          created_at?: string
          end_date?: string
          id?: string
          insurance_type?: string
          notes?: string | null
          policy_number?: string
          premium_amount?: number | null
          provider?: string
          start_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_insurance_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_maintenance: {
        Row: {
          asset_id: string
          completed_date: string | null
          cost: number | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          next_maintenance_date: string | null
          notes: string | null
          performed_by: string | null
          priority: string | null
          scheduled_date: string | null
          status: string
          title: string
          type: string
          updated_at: string
          vendor: string | null
        }
        Insert: {
          asset_id: string
          completed_date?: string | null
          cost?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          next_maintenance_date?: string | null
          notes?: string | null
          performed_by?: string | null
          priority?: string | null
          scheduled_date?: string | null
          status?: string
          title: string
          type?: string
          updated_at?: string
          vendor?: string | null
        }
        Update: {
          asset_id?: string
          completed_date?: string | null
          cost?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          next_maintenance_date?: string | null
          notes?: string | null
          performed_by?: string | null
          priority?: string | null
          scheduled_date?: string | null
          status?: string
          title?: string
          type?: string
          updated_at?: string
          vendor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_maintenance_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_movements: {
        Row: {
          approval_date: string | null
          approved_by: string | null
          asset_id: string
          created_at: string
          created_by: string | null
          from_custodian: string | null
          from_department: string | null
          from_location: string | null
          id: string
          movement_date: string
          movement_type: string
          notes: string | null
          reason: string | null
          status: string
          to_custodian: string | null
          to_department: string | null
          to_location: string | null
          updated_at: string
        }
        Insert: {
          approval_date?: string | null
          approved_by?: string | null
          asset_id: string
          created_at?: string
          created_by?: string | null
          from_custodian?: string | null
          from_department?: string | null
          from_location?: string | null
          id?: string
          movement_date?: string
          movement_type?: string
          notes?: string | null
          reason?: string | null
          status?: string
          to_custodian?: string | null
          to_department?: string | null
          to_location?: string | null
          updated_at?: string
        }
        Update: {
          approval_date?: string | null
          approved_by?: string | null
          asset_id?: string
          created_at?: string
          created_by?: string | null
          from_custodian?: string | null
          from_department?: string | null
          from_location?: string | null
          id?: string
          movement_date?: string
          movement_type?: string
          notes?: string | null
          reason?: string | null
          status?: string
          to_custodian?: string | null
          to_department?: string | null
          to_location?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_movements_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_revaluations: {
        Row: {
          appraiser: string | null
          approved_at: string | null
          approved_by: string | null
          asset_id: string | null
          asset_name: string
          asset_number: string | null
          category: string | null
          created_at: string
          difference: number
          id: string
          method: string
          new_value: number
          notes: string | null
          previous_value: number
          reason: string | null
          revaluation_date: string
          status: string
          updated_at: string
        }
        Insert: {
          appraiser?: string | null
          approved_at?: string | null
          approved_by?: string | null
          asset_id?: string | null
          asset_name: string
          asset_number?: string | null
          category?: string | null
          created_at?: string
          difference?: number
          id?: string
          method: string
          new_value?: number
          notes?: string | null
          previous_value?: number
          reason?: string | null
          revaluation_date?: string
          status?: string
          updated_at?: string
        }
        Update: {
          appraiser?: string | null
          approved_at?: string | null
          approved_by?: string | null
          asset_id?: string | null
          asset_name?: string
          asset_number?: string | null
          category?: string | null
          created_at?: string
          difference?: number
          id?: string
          method?: string
          new_value?: number
          notes?: string | null
          previous_value?: number
          reason?: string | null
          revaluation_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_revaluations_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_sub_units: {
        Row: {
          asset_id: string
          barcode: string | null
          condition: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          quantity: number | null
          serial_number: string | null
          status: string
          updated_at: string
        }
        Insert: {
          asset_id: string
          barcode?: string | null
          condition?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          quantity?: number | null
          serial_number?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          asset_id?: string
          barcode?: string | null
          condition?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          quantity?: number | null
          serial_number?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_sub_units_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_warranties: {
        Row: {
          asset_id: string
          attachments: Json | null
          contact_info: string | null
          contract_number: string | null
          cost: number | null
          coverage: string | null
          created_at: string
          end_date: string
          id: string
          notes: string | null
          provider: string
          start_date: string
          status: string
          updated_at: string
          warranty_type: string
        }
        Insert: {
          asset_id: string
          attachments?: Json | null
          contact_info?: string | null
          contract_number?: string | null
          cost?: number | null
          coverage?: string | null
          created_at?: string
          end_date: string
          id?: string
          notes?: string | null
          provider: string
          start_date: string
          status?: string
          updated_at?: string
          warranty_type?: string
        }
        Update: {
          asset_id?: string
          attachments?: Json | null
          contact_info?: string | null
          contract_number?: string | null
          cost?: number | null
          coverage?: string | null
          created_at?: string
          end_date?: string
          id?: string
          notes?: string | null
          provider?: string
          start_date?: string
          status?: string
          updated_at?: string
          warranty_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_warranties_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          accumulated_depreciation: number | null
          acquisition_cost: number | null
          acquisition_source: string | null
          asset_number: string
          barcode: string | null
          brand: string | null
          building: string | null
          category: string
          classification_code: string | null
          condition: string
          created_at: string
          created_by: string | null
          current_value: number | null
          custodian: string | null
          custodian_id: string | null
          department: string | null
          depreciation_method: string | null
          description: string | null
          donor_agreement_number: string | null
          donor_name: string | null
          donor_restriction_period: string | null
          donor_restrictions: string | null
          donor_supervising_entity: string | null
          floor: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          is_waqf: boolean | null
          location: string | null
          manufacturer: string | null
          model: string | null
          name: string
          name_en: string | null
          notes: string | null
          parent_asset_id: string | null
          purchase_date: string | null
          purchase_order_number: string | null
          quantity: number | null
          room: string | null
          salvage_value: number | null
          serial_number: string | null
          status: string
          sub_category: string | null
          supplier: string | null
          unit: string | null
          updated_at: string
          updated_by: string | null
          useful_life_years: number | null
          warranty_expiry: string | null
        }
        Insert: {
          accumulated_depreciation?: number | null
          acquisition_cost?: number | null
          acquisition_source?: string | null
          asset_number: string
          barcode?: string | null
          brand?: string | null
          building?: string | null
          category?: string
          classification_code?: string | null
          condition?: string
          created_at?: string
          created_by?: string | null
          current_value?: number | null
          custodian?: string | null
          custodian_id?: string | null
          department?: string | null
          depreciation_method?: string | null
          description?: string | null
          donor_agreement_number?: string | null
          donor_name?: string | null
          donor_restriction_period?: string | null
          donor_restrictions?: string | null
          donor_supervising_entity?: string | null
          floor?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_waqf?: boolean | null
          location?: string | null
          manufacturer?: string | null
          model?: string | null
          name: string
          name_en?: string | null
          notes?: string | null
          parent_asset_id?: string | null
          purchase_date?: string | null
          purchase_order_number?: string | null
          quantity?: number | null
          room?: string | null
          salvage_value?: number | null
          serial_number?: string | null
          status?: string
          sub_category?: string | null
          supplier?: string | null
          unit?: string | null
          updated_at?: string
          updated_by?: string | null
          useful_life_years?: number | null
          warranty_expiry?: string | null
        }
        Update: {
          accumulated_depreciation?: number | null
          acquisition_cost?: number | null
          acquisition_source?: string | null
          asset_number?: string
          barcode?: string | null
          brand?: string | null
          building?: string | null
          category?: string
          classification_code?: string | null
          condition?: string
          created_at?: string
          created_by?: string | null
          current_value?: number | null
          custodian?: string | null
          custodian_id?: string | null
          department?: string | null
          depreciation_method?: string | null
          description?: string | null
          donor_agreement_number?: string | null
          donor_name?: string | null
          donor_restriction_period?: string | null
          donor_restrictions?: string | null
          donor_supervising_entity?: string | null
          floor?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_waqf?: boolean | null
          location?: string | null
          manufacturer?: string | null
          model?: string | null
          name?: string
          name_en?: string | null
          notes?: string | null
          parent_asset_id?: string | null
          purchase_date?: string | null
          purchase_order_number?: string | null
          quantity?: number | null
          room?: string | null
          salvage_value?: number | null
          serial_number?: string | null
          status?: string
          sub_category?: string | null
          supplier?: string | null
          unit?: string | null
          updated_at?: string
          updated_by?: string | null
          useful_life_years?: number | null
          warranty_expiry?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_parent_asset_id_fkey"
            columns: ["parent_asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          new_value: Json | null
          notes: string | null
          old_value: Json | null
          performed_by: string
        }
        Insert: {
          action: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          new_value?: Json | null
          notes?: string | null
          old_value?: Json | null
          performed_by?: string
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          new_value?: Json | null
          notes?: string | null
          old_value?: Json | null
          performed_by?: string
        }
        Relationships: []
      }
      capex_budget_items: {
        Row: {
          approval_date: string | null
          approved_amount: number
          approved_by: string | null
          budget_code: string
          category: string | null
          consumed_amount: number
          created_at: string
          department: string | null
          fiscal_year: string
          id: string
          notes: string | null
          remaining_amount: number | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          approval_date?: string | null
          approved_amount?: number
          approved_by?: string | null
          budget_code: string
          category?: string | null
          consumed_amount?: number
          created_at?: string
          department?: string | null
          fiscal_year: string
          id?: string
          notes?: string | null
          remaining_amount?: number | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          approval_date?: string | null
          approved_amount?: number
          approved_by?: string | null
          budget_code?: string
          category?: string | null
          consumed_amount?: number
          created_at?: string
          department?: string | null
          fiscal_year?: string
          id?: string
          notes?: string | null
          remaining_amount?: number | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      cleaning_complaints: {
        Row: {
          assigned_to: string | null
          created_at: string | null
          description: string | null
          facility: string | null
          id: string
          location: string | null
          reported_at: string | null
          reported_by: string | null
          resolution: string | null
          resolved_at: string | null
          severity: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string | null
          description?: string | null
          facility?: string | null
          id?: string
          location?: string | null
          reported_at?: string | null
          reported_by?: string | null
          resolution?: string | null
          resolved_at?: string | null
          severity?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          created_at?: string | null
          description?: string | null
          facility?: string | null
          id?: string
          location?: string | null
          reported_at?: string | null
          reported_by?: string | null
          resolution?: string | null
          resolved_at?: string | null
          severity?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      cleaning_records: {
        Row: {
          checklist: Json | null
          corrective_actions: string | null
          created_at: string
          facility: string | null
          floor: string | null
          id: string
          images: string[] | null
          inspection_date: string | null
          inspector: string | null
          issues: string | null
          notes: string | null
          overall_score: number | null
          shift: string | null
          status: string | null
          updated_at: string
          zone: string | null
        }
        Insert: {
          checklist?: Json | null
          corrective_actions?: string | null
          created_at?: string
          facility?: string | null
          floor?: string | null
          id?: string
          images?: string[] | null
          inspection_date?: string | null
          inspector?: string | null
          issues?: string | null
          notes?: string | null
          overall_score?: number | null
          shift?: string | null
          status?: string | null
          updated_at?: string
          zone?: string | null
        }
        Update: {
          checklist?: Json | null
          corrective_actions?: string | null
          created_at?: string
          facility?: string | null
          floor?: string | null
          id?: string
          images?: string[] | null
          inspection_date?: string | null
          inspector?: string | null
          issues?: string | null
          notes?: string | null
          overall_score?: number | null
          shift?: string | null
          status?: string | null
          updated_at?: string
          zone?: string | null
        }
        Relationships: []
      }
      consumable_consumption_records: {
        Row: {
          actual: number | null
          category: string
          created_at: string
          id: string
          month: string
          planned: number | null
          variance: number | null
        }
        Insert: {
          actual?: number | null
          category: string
          created_at?: string
          id?: string
          month: string
          planned?: number | null
          variance?: number | null
        }
        Update: {
          actual?: number | null
          category?: string
          created_at?: string
          id?: string
          month?: string
          planned?: number | null
          variance?: number | null
        }
        Relationships: []
      }
      consumable_dispense_requests: {
        Row: {
          approved_by: string | null
          approved_date: string | null
          consumable_id: string | null
          consumable_name: string
          created_at: string
          department: string | null
          dispensed_date: string | null
          id: string
          justification: string | null
          priority: string | null
          quantity: number
          request_date: string
          request_number: string
          requester: string
          status: string
          unit: string | null
          updated_at: string
        }
        Insert: {
          approved_by?: string | null
          approved_date?: string | null
          consumable_id?: string | null
          consumable_name: string
          created_at?: string
          department?: string | null
          dispensed_date?: string | null
          id?: string
          justification?: string | null
          priority?: string | null
          quantity?: number
          request_date?: string
          request_number: string
          requester: string
          status?: string
          unit?: string | null
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          approved_date?: string | null
          consumable_id?: string | null
          consumable_name?: string
          created_at?: string
          department?: string | null
          dispensed_date?: string | null
          id?: string
          justification?: string | null
          priority?: string | null
          quantity?: number
          request_date?: string
          request_number?: string
          requester?: string
          status?: string
          unit?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consumable_dispense_requests_consumable_id_fkey"
            columns: ["consumable_id"]
            isOneToOne: false
            referencedRelation: "consumables"
            referencedColumns: ["id"]
          },
        ]
      }
      consumable_reorder_alerts: {
        Row: {
          alert_level: string | null
          consumable_id: string | null
          consumable_name: string
          created_at: string
          current_stock: number | null
          days_until_stockout: number | null
          estimated_cost: number | null
          id: string
          is_active: boolean | null
          lead_time_days: number | null
          max_stock: number | null
          reorder_level: number | null
          suggested_order_qty: number | null
          supplier: string | null
          updated_at: string
        }
        Insert: {
          alert_level?: string | null
          consumable_id?: string | null
          consumable_name: string
          created_at?: string
          current_stock?: number | null
          days_until_stockout?: number | null
          estimated_cost?: number | null
          id?: string
          is_active?: boolean | null
          lead_time_days?: number | null
          max_stock?: number | null
          reorder_level?: number | null
          suggested_order_qty?: number | null
          supplier?: string | null
          updated_at?: string
        }
        Update: {
          alert_level?: string | null
          consumable_id?: string | null
          consumable_name?: string
          created_at?: string
          current_stock?: number | null
          days_until_stockout?: number | null
          estimated_cost?: number | null
          id?: string
          is_active?: boolean | null
          lead_time_days?: number | null
          max_stock?: number | null
          reorder_level?: number | null
          suggested_order_qty?: number | null
          supplier?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consumable_reorder_alerts_consumable_id_fkey"
            columns: ["consumable_id"]
            isOneToOne: false
            referencedRelation: "consumables"
            referencedColumns: ["id"]
          },
        ]
      }
      consumables: {
        Row: {
          barcode: string | null
          batch_number: string | null
          category: string
          code: string
          created_at: string
          current_stock: number | null
          expiry_date: string | null
          id: string
          last_refill: string | null
          location: string | null
          max_stock: number | null
          monthly_rate: number | null
          name: string
          notes: string | null
          reorder_level: number | null
          supplier: string | null
          unit: string
          unit_cost: number | null
          updated_at: string
        }
        Insert: {
          barcode?: string | null
          batch_number?: string | null
          category?: string
          code: string
          created_at?: string
          current_stock?: number | null
          expiry_date?: string | null
          id?: string
          last_refill?: string | null
          location?: string | null
          max_stock?: number | null
          monthly_rate?: number | null
          name: string
          notes?: string | null
          reorder_level?: number | null
          supplier?: string | null
          unit?: string
          unit_cost?: number | null
          updated_at?: string
        }
        Update: {
          barcode?: string | null
          batch_number?: string | null
          category?: string
          code?: string
          created_at?: string
          current_stock?: number | null
          expiry_date?: string | null
          id?: string
          last_refill?: string | null
          location?: string | null
          max_stock?: number | null
          monthly_rate?: number | null
          name?: string
          notes?: string | null
          reorder_level?: number | null
          supplier?: string | null
          unit?: string
          unit_cost?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      custody_alerts: {
        Row: {
          alert_type: string
          created_at: string
          due_date: string | null
          escalated_to: string | null
          escalation_level: number | null
          handover_id: string
          id: string
          is_dismissed: boolean | null
          is_read: boolean | null
          message: string | null
          recipient_id: string | null
          severity: string | null
          title: string
        }
        Insert: {
          alert_type?: string
          created_at?: string
          due_date?: string | null
          escalated_to?: string | null
          escalation_level?: number | null
          handover_id: string
          id?: string
          is_dismissed?: boolean | null
          is_read?: boolean | null
          message?: string | null
          recipient_id?: string | null
          severity?: string | null
          title: string
        }
        Update: {
          alert_type?: string
          created_at?: string
          due_date?: string | null
          escalated_to?: string | null
          escalation_level?: number | null
          handover_id?: string
          id?: string
          is_dismissed?: boolean | null
          is_read?: boolean | null
          message?: string | null
          recipient_id?: string | null
          severity?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "custody_alerts_handover_id_fkey"
            columns: ["handover_id"]
            isOneToOne: false
            referencedRelation: "custody_handovers"
            referencedColumns: ["id"]
          },
        ]
      }
      custody_audit_log: {
        Row: {
          action: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          new_value: Json | null
          notes: string | null
          old_value: Json | null
          performed_by: string
        }
        Insert: {
          action: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          new_value?: Json | null
          notes?: string | null
          old_value?: Json | null
          performed_by: string
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          new_value?: Json | null
          notes?: string | null
          old_value?: Json | null
          performed_by?: string
        }
        Relationships: []
      }
      custody_definitions: {
        Row: {
          category: string
          code: string
          created_at: string
          default_value: number | null
          description: string | null
          id: string
          is_active: boolean | null
          is_returnable: boolean | null
          max_duration_days: number | null
          name: string
          name_en: string | null
          notes: string | null
          requires_approval: boolean | null
          updated_at: string
        }
        Insert: {
          category?: string
          code: string
          created_at?: string
          default_value?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_returnable?: boolean | null
          max_duration_days?: number | null
          name: string
          name_en?: string | null
          notes?: string | null
          requires_approval?: boolean | null
          updated_at?: string
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          default_value?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_returnable?: boolean | null
          max_duration_days?: number | null
          name?: string
          name_en?: string | null
          notes?: string | null
          requires_approval?: boolean | null
          updated_at?: string
        }
        Relationships: []
      }
      custody_handovers: {
        Row: {
          actual_return_date: string | null
          approval_date: string | null
          approved_by: string | null
          asset_id: string | null
          attachments: Json | null
          condition_at_handover: string | null
          condition_at_return: string | null
          created_at: string
          created_by: string | null
          custody_definition_id: string | null
          estimated_value: number | null
          expected_return_date: string | null
          handed_by: string | null
          handover_date: string
          handover_number: string
          id: string
          item_description: string | null
          item_name: string
          location: string | null
          notes: string | null
          purpose: string | null
          quantity: number | null
          recipient_department: string | null
          recipient_id: string
          recipient_job_title: string | null
          recipient_name: string
          recipient_phone: string | null
          status: string
          terms_accepted: boolean | null
          updated_at: string
        }
        Insert: {
          actual_return_date?: string | null
          approval_date?: string | null
          approved_by?: string | null
          asset_id?: string | null
          attachments?: Json | null
          condition_at_handover?: string | null
          condition_at_return?: string | null
          created_at?: string
          created_by?: string | null
          custody_definition_id?: string | null
          estimated_value?: number | null
          expected_return_date?: string | null
          handed_by?: string | null
          handover_date?: string
          handover_number: string
          id?: string
          item_description?: string | null
          item_name: string
          location?: string | null
          notes?: string | null
          purpose?: string | null
          quantity?: number | null
          recipient_department?: string | null
          recipient_id: string
          recipient_job_title?: string | null
          recipient_name: string
          recipient_phone?: string | null
          status?: string
          terms_accepted?: boolean | null
          updated_at?: string
        }
        Update: {
          actual_return_date?: string | null
          approval_date?: string | null
          approved_by?: string | null
          asset_id?: string | null
          attachments?: Json | null
          condition_at_handover?: string | null
          condition_at_return?: string | null
          created_at?: string
          created_by?: string | null
          custody_definition_id?: string | null
          estimated_value?: number | null
          expected_return_date?: string | null
          handed_by?: string | null
          handover_date?: string
          handover_number?: string
          id?: string
          item_description?: string | null
          item_name?: string
          location?: string | null
          notes?: string | null
          purpose?: string | null
          quantity?: number | null
          recipient_department?: string | null
          recipient_id?: string
          recipient_job_title?: string | null
          recipient_name?: string
          recipient_phone?: string | null
          status?: string
          terms_accepted?: boolean | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "custody_handovers_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custody_handovers_custody_definition_id_fkey"
            columns: ["custody_definition_id"]
            isOneToOne: false
            referencedRelation: "custody_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      custody_inventory_campaigns: {
        Row: {
          campaign_date: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          notes: string | null
          status: string
          updated_at: string
        }
        Insert: {
          campaign_date?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          notes?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          campaign_date?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      custody_inventory_items: {
        Row: {
          campaign_id: string
          category: string | null
          condition: string | null
          created_at: string
          department: string | null
          employee_id: string
          employee_name: string
          estimated_value: number | null
          handover_date: string | null
          id: string
          inventory_date: string
          item_code: string | null
          item_name: string
          job_title: string | null
          location: string | null
          notes: string | null
          quantity: number | null
          serial_number: string | null
          status: string
          updated_at: string
          verified_by: string | null
        }
        Insert: {
          campaign_id: string
          category?: string | null
          condition?: string | null
          created_at?: string
          department?: string | null
          employee_id: string
          employee_name: string
          estimated_value?: number | null
          handover_date?: string | null
          id?: string
          inventory_date?: string
          item_code?: string | null
          item_name: string
          job_title?: string | null
          location?: string | null
          notes?: string | null
          quantity?: number | null
          serial_number?: string | null
          status?: string
          updated_at?: string
          verified_by?: string | null
        }
        Update: {
          campaign_id?: string
          category?: string | null
          condition?: string | null
          created_at?: string
          department?: string | null
          employee_id?: string
          employee_name?: string
          estimated_value?: number | null
          handover_date?: string | null
          id?: string
          inventory_date?: string
          item_code?: string | null
          item_name?: string
          job_title?: string | null
          location?: string | null
          notes?: string | null
          quantity?: number | null
          serial_number?: string | null
          status?: string
          updated_at?: string
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "custody_inventory_items_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "custody_inventory_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      custody_returns: {
        Row: {
          attachments: Json | null
          condition: string | null
          condition_notes: string | null
          created_at: string
          damage_cost: number | null
          handover_id: string
          id: string
          inspected_by: string | null
          inspection_date: string | null
          inspection_notes: string | null
          inspection_status: string | null
          notes: string | null
          received_by: string | null
          return_date: string
          return_number: string
          returned_by: string
          status: string
          updated_at: string
        }
        Insert: {
          attachments?: Json | null
          condition?: string | null
          condition_notes?: string | null
          created_at?: string
          damage_cost?: number | null
          handover_id: string
          id?: string
          inspected_by?: string | null
          inspection_date?: string | null
          inspection_notes?: string | null
          inspection_status?: string | null
          notes?: string | null
          received_by?: string | null
          return_date?: string
          return_number: string
          returned_by: string
          status?: string
          updated_at?: string
        }
        Update: {
          attachments?: Json | null
          condition?: string | null
          condition_notes?: string | null
          created_at?: string
          damage_cost?: number | null
          handover_id?: string
          id?: string
          inspected_by?: string | null
          inspection_date?: string | null
          inspection_notes?: string | null
          inspection_status?: string | null
          notes?: string | null
          received_by?: string | null
          return_date?: string
          return_number?: string
          returned_by?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "custody_returns_handover_id_fkey"
            columns: ["handover_id"]
            isOneToOne: false
            referencedRelation: "custody_handovers"
            referencedColumns: ["id"]
          },
        ]
      }
      custody_transfers: {
        Row: {
          approved_by: string | null
          asset_id: string | null
          asset_name: string
          condition: string | null
          created_at: string
          from_department: string | null
          from_employee_id: string
          from_employee_name: string
          handover_id: string
          id: string
          notes: string | null
          reason: string | null
          status: string | null
          to_department: string | null
          to_employee_id: string
          to_employee_name: string
          transfer_date: string
          transfer_number: string
          updated_at: string
        }
        Insert: {
          approved_by?: string | null
          asset_id?: string | null
          asset_name: string
          condition?: string | null
          created_at?: string
          from_department?: string | null
          from_employee_id: string
          from_employee_name: string
          handover_id: string
          id?: string
          notes?: string | null
          reason?: string | null
          status?: string | null
          to_department?: string | null
          to_employee_id: string
          to_employee_name: string
          transfer_date?: string
          transfer_number: string
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          asset_id?: string | null
          asset_name?: string
          condition?: string | null
          created_at?: string
          from_department?: string | null
          from_employee_id?: string
          from_employee_name?: string
          handover_id?: string
          id?: string
          notes?: string | null
          reason?: string | null
          status?: string | null
          to_department?: string | null
          to_employee_id?: string
          to_employee_name?: string
          transfer_date?: string
          transfer_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "custody_transfers_handover_id_fkey"
            columns: ["handover_id"]
            isOneToOne: false
            referencedRelation: "custody_handovers"
            referencedColumns: ["id"]
          },
        ]
      }
      d3_inspections: {
        Row: {
          accessible: string | null
          body: string | null
          created_at: string
          expiry_date: string | null
          extinguisher_id: string | null
          hose: string | null
          id: string
          inspection_date: string | null
          inspector: string | null
          label: string | null
          location: string | null
          notes: string | null
          pressure_gauge: string | null
          result: string | null
          safety_pin: string | null
          signage: string | null
          type: string | null
          updated_at: string
          weight: string | null
        }
        Insert: {
          accessible?: string | null
          body?: string | null
          created_at?: string
          expiry_date?: string | null
          extinguisher_id?: string | null
          hose?: string | null
          id?: string
          inspection_date?: string | null
          inspector?: string | null
          label?: string | null
          location?: string | null
          notes?: string | null
          pressure_gauge?: string | null
          result?: string | null
          safety_pin?: string | null
          signage?: string | null
          type?: string | null
          updated_at?: string
          weight?: string | null
        }
        Update: {
          accessible?: string | null
          body?: string | null
          created_at?: string
          expiry_date?: string | null
          extinguisher_id?: string | null
          hose?: string | null
          id?: string
          inspection_date?: string | null
          inspector?: string | null
          label?: string | null
          location?: string | null
          notes?: string | null
          pressure_gauge?: string | null
          result?: string | null
          safety_pin?: string | null
          signage?: string | null
          type?: string | null
          updated_at?: string
          weight?: string | null
        }
        Relationships: []
      }
      daily_cleaning_records: {
        Row: {
          area: string | null
          created_at: string | null
          date: string | null
          facility: string | null
          id: string
          items: Json | null
          overall_status: string | null
          ref_number: string | null
          shift: string | null
          supervisor: string | null
          updated_at: string | null
          workers: Json | null
        }
        Insert: {
          area?: string | null
          created_at?: string | null
          date?: string | null
          facility?: string | null
          id?: string
          items?: Json | null
          overall_status?: string | null
          ref_number?: string | null
          shift?: string | null
          supervisor?: string | null
          updated_at?: string | null
          workers?: Json | null
        }
        Update: {
          area?: string | null
          created_at?: string | null
          date?: string | null
          facility?: string | null
          id?: string
          items?: Json | null
          overall_status?: string | null
          ref_number?: string | null
          shift?: string | null
          supervisor?: string | null
          updated_at?: string | null
          workers?: Json | null
        }
        Relationships: []
      }
      daily_inspections: {
        Row: {
          created_at: string
          date: string | null
          facility: string | null
          id: string
          inspector: string | null
          items: Json | null
          overall_result: string | null
          ref_number: string | null
          remarks: string | null
          shift: string | null
          signature: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          date?: string | null
          facility?: string | null
          id?: string
          inspector?: string | null
          items?: Json | null
          overall_result?: string | null
          ref_number?: string | null
          remarks?: string | null
          shift?: string | null
          signature?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string | null
          facility?: string | null
          id?: string
          inspector?: string | null
          items?: Json | null
          overall_result?: string | null
          ref_number?: string | null
          remarks?: string | null
          shift?: string | null
          signature?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      depreciation_entries: {
        Row: {
          accumulated_depreciation: number
          asset_id: string
          book_value: number
          created_at: string
          depreciation_amount: number
          fiscal_year: string | null
          id: string
          is_posted: boolean | null
          journal_entry_ref: string | null
          method: string | null
          period_end: string
          period_start: string
        }
        Insert: {
          accumulated_depreciation?: number
          asset_id: string
          book_value?: number
          created_at?: string
          depreciation_amount?: number
          fiscal_year?: string | null
          id?: string
          is_posted?: boolean | null
          journal_entry_ref?: string | null
          method?: string | null
          period_end: string
          period_start: string
        }
        Update: {
          accumulated_depreciation?: number
          asset_id?: string
          book_value?: number
          created_at?: string
          depreciation_amount?: number
          fiscal_year?: string | null
          id?: string
          is_posted?: boolean | null
          journal_entry_ref?: string | null
          method?: string | null
          period_end?: string
          period_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "depreciation_entries_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      dispensing_requests: {
        Row: {
          approved_by: string | null
          created_at: string
          date: string
          department: string | null
          id: string
          item_id: string
          notes: string | null
          quantity: number
          requester: string
          status: string
          updated_at: string
          warehouse_id: string | null
        }
        Insert: {
          approved_by?: string | null
          created_at?: string
          date?: string
          department?: string | null
          id?: string
          item_id: string
          notes?: string | null
          quantity: number
          requester: string
          status?: string
          updated_at?: string
          warehouse_id?: string | null
        }
        Update: {
          approved_by?: string | null
          created_at?: string
          date?: string
          department?: string | null
          id?: string
          item_id?: string
          notes?: string | null
          quantity?: number
          requester?: string
          status?: string
          updated_at?: string
          warehouse_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dispensing_requests_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dispensing_requests_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      drivers: {
        Row: {
          assigned_vehicle: string | null
          blood_type: string | null
          created_at: string
          department: string | null
          employee_number: string | null
          id: string
          id_number: string
          is_active: boolean | null
          job_title: string | null
          join_date: string | null
          license_expiry: string | null
          license_issue_date: string | null
          license_number: string | null
          license_type: string | null
          name: string
          nationality: string | null
          notes: string | null
          phone: string | null
          status: string
          updated_at: string
        }
        Insert: {
          assigned_vehicle?: string | null
          blood_type?: string | null
          created_at?: string
          department?: string | null
          employee_number?: string | null
          id?: string
          id_number: string
          is_active?: boolean | null
          job_title?: string | null
          join_date?: string | null
          license_expiry?: string | null
          license_issue_date?: string | null
          license_number?: string | null
          license_type?: string | null
          name: string
          nationality?: string | null
          notes?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_vehicle?: string | null
          blood_type?: string | null
          created_at?: string
          department?: string | null
          employee_number?: string | null
          id?: string
          id_number?: string
          is_active?: boolean | null
          job_title?: string | null
          join_date?: string | null
          license_expiry?: string | null
          license_issue_date?: string | null
          license_number?: string | null
          license_type?: string | null
          name?: string
          nationality?: string | null
          notes?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      energy_initiatives: {
        Row: {
          actual_savings: number | null
          category: string | null
          created_at: string
          description: string | null
          end_date: string | null
          estimated_savings: number | null
          id: string
          investment_cost: number | null
          notes: string | null
          responsible: string | null
          start_date: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          actual_savings?: number | null
          category?: string | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          estimated_savings?: number | null
          id?: string
          investment_cost?: number | null
          notes?: string | null
          responsible?: string | null
          start_date?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          actual_savings?: number | null
          category?: string | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          estimated_savings?: number | null
          id?: string
          investment_cost?: number | null
          notes?: string | null
          responsible?: string | null
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      energy_readings: {
        Row: {
          building: string
          consumption: number | null
          cost: number | null
          created_at: string
          electricity: number | null
          electricity_cost: number | null
          fuel: number | null
          fuel_cost: number | null
          id: string
          meter_type: string
          month: string | null
          notes: string | null
          peak_demand: number | null
          power_factor: number | null
          previous_reading: number | null
          reading_date: string
          reading_value: number
          unit: string | null
          updated_at: string
          water: number | null
          water_cost: number | null
        }
        Insert: {
          building: string
          consumption?: number | null
          cost?: number | null
          created_at?: string
          electricity?: number | null
          electricity_cost?: number | null
          fuel?: number | null
          fuel_cost?: number | null
          id?: string
          meter_type?: string
          month?: string | null
          notes?: string | null
          peak_demand?: number | null
          power_factor?: number | null
          previous_reading?: number | null
          reading_date?: string
          reading_value?: number
          unit?: string | null
          updated_at?: string
          water?: number | null
          water_cost?: number | null
        }
        Update: {
          building?: string
          consumption?: number | null
          cost?: number | null
          created_at?: string
          electricity?: number | null
          electricity_cost?: number | null
          fuel?: number | null
          fuel_cost?: number | null
          id?: string
          meter_type?: string
          month?: string | null
          notes?: string | null
          peak_demand?: number | null
          power_factor?: number | null
          previous_reading?: number | null
          reading_date?: string
          reading_value?: number
          unit?: string | null
          updated_at?: string
          water?: number | null
          water_cost?: number | null
        }
        Relationships: []
      }
      evacuation_drills: {
        Row: {
          assembly_point: string | null
          attachments: string[] | null
          coordinator: string | null
          created_at: string
          drill_date: string | null
          drill_number: string | null
          drill_type: string | null
          end_time: string | null
          evacuation_time_seconds: number | null
          evaluator: string | null
          facility: string | null
          id: string
          issues_found: Json | null
          notes: string | null
          overall_rating: string | null
          participants_count: number | null
          recommendations: string | null
          results: Json | null
          scenario: string | null
          start_time: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          assembly_point?: string | null
          attachments?: string[] | null
          coordinator?: string | null
          created_at?: string
          drill_date?: string | null
          drill_number?: string | null
          drill_type?: string | null
          end_time?: string | null
          evacuation_time_seconds?: number | null
          evaluator?: string | null
          facility?: string | null
          id?: string
          issues_found?: Json | null
          notes?: string | null
          overall_rating?: string | null
          participants_count?: number | null
          recommendations?: string | null
          results?: Json | null
          scenario?: string | null
          start_time?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          assembly_point?: string | null
          attachments?: string[] | null
          coordinator?: string | null
          created_at?: string
          drill_date?: string | null
          drill_number?: string | null
          drill_type?: string | null
          end_time?: string | null
          evacuation_time_seconds?: number | null
          evaluator?: string | null
          facility?: string | null
          id?: string
          issues_found?: Json | null
          notes?: string | null
          overall_rating?: string | null
          participants_count?: number | null
          recommendations?: string | null
          results?: Json | null
          scenario?: string | null
          start_time?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      event_bookings: {
        Row: {
          attachments: Json | null
          booking_date: string
          booking_number: string
          booking_type: string
          check_in_date: string | null
          check_out_date: string | null
          confirmation_number: string | null
          created_at: string
          created_by: string | null
          currency: string | null
          dropoff_location: string | null
          end_time: string | null
          event_plan_id: string | null
          event_request_id: string | null
          guests: Json | null
          id: string
          invoice_number: string | null
          item_name: string
          meal_plan: string | null
          notes: string | null
          passengers: number | null
          payment_method: string | null
          payment_status: string | null
          pickup_location: string | null
          provider_contact: string | null
          provider_vendor: string | null
          quantity: number | null
          room_id: string | null
          room_type: string | null
          start_time: string | null
          status: string
          total_cost: number | null
          unit_cost: number | null
          updated_at: string
          vehicle_type: string | null
        }
        Insert: {
          attachments?: Json | null
          booking_date: string
          booking_number: string
          booking_type: string
          check_in_date?: string | null
          check_out_date?: string | null
          confirmation_number?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          dropoff_location?: string | null
          end_time?: string | null
          event_plan_id?: string | null
          event_request_id?: string | null
          guests?: Json | null
          id?: string
          invoice_number?: string | null
          item_name: string
          meal_plan?: string | null
          notes?: string | null
          passengers?: number | null
          payment_method?: string | null
          payment_status?: string | null
          pickup_location?: string | null
          provider_contact?: string | null
          provider_vendor?: string | null
          quantity?: number | null
          room_id?: string | null
          room_type?: string | null
          start_time?: string | null
          status?: string
          total_cost?: number | null
          unit_cost?: number | null
          updated_at?: string
          vehicle_type?: string | null
        }
        Update: {
          attachments?: Json | null
          booking_date?: string
          booking_number?: string
          booking_type?: string
          check_in_date?: string | null
          check_out_date?: string | null
          confirmation_number?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          dropoff_location?: string | null
          end_time?: string | null
          event_plan_id?: string | null
          event_request_id?: string | null
          guests?: Json | null
          id?: string
          invoice_number?: string | null
          item_name?: string
          meal_plan?: string | null
          notes?: string | null
          passengers?: number | null
          payment_method?: string | null
          payment_status?: string | null
          pickup_location?: string | null
          provider_contact?: string | null
          provider_vendor?: string | null
          quantity?: number | null
          room_id?: string | null
          room_type?: string | null
          start_time?: string | null
          status?: string
          total_cost?: number | null
          unit_cost?: number | null
          updated_at?: string
          vehicle_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_bookings_event_plan_id_fkey"
            columns: ["event_plan_id"]
            isOneToOne: false
            referencedRelation: "event_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_bookings_event_request_id_fkey"
            columns: ["event_request_id"]
            isOneToOne: false
            referencedRelation: "event_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_bookings_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "meeting_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      event_correspondence: {
        Row: {
          attachments: Json | null
          content: string | null
          correspondence_type: string
          created_at: string
          created_by: string | null
          event_request_id: string | null
          id: string
          received_date: string | null
          received_from: string | null
          recipient_email: string | null
          recipient_name: string | null
          recipient_organization: string | null
          recipient_phone: string | null
          recipient_type: string | null
          reference_number: string
          requires_response: boolean | null
          response_date: string | null
          response_deadline: string | null
          response_received: boolean | null
          sent_by: string | null
          sent_date: string | null
          status: string
          subject: string
          updated_at: string
        }
        Insert: {
          attachments?: Json | null
          content?: string | null
          correspondence_type: string
          created_at?: string
          created_by?: string | null
          event_request_id?: string | null
          id?: string
          received_date?: string | null
          received_from?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          recipient_organization?: string | null
          recipient_phone?: string | null
          recipient_type?: string | null
          reference_number: string
          requires_response?: boolean | null
          response_date?: string | null
          response_deadline?: string | null
          response_received?: boolean | null
          sent_by?: string | null
          sent_date?: string | null
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          attachments?: Json | null
          content?: string | null
          correspondence_type?: string
          created_at?: string
          created_by?: string | null
          event_request_id?: string | null
          id?: string
          received_date?: string | null
          received_from?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          recipient_organization?: string | null
          recipient_phone?: string | null
          recipient_type?: string | null
          reference_number?: string
          requires_response?: boolean | null
          response_date?: string | null
          response_deadline?: string | null
          response_received?: boolean | null
          sent_by?: string | null
          sent_date?: string | null
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_correspondence_event_request_id_fkey"
            columns: ["event_request_id"]
            isOneToOne: false
            referencedRelation: "event_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      event_evaluations: {
        Row: {
          actual_attendees: number | null
          actual_costs: Json | null
          attachments: Json | null
          attendee_satisfaction_score: number | null
          attendees_variance: number | null
          budget_variance: number | null
          created_at: string
          created_by: string | null
          evaluation_number: string
          event_plan_id: string | null
          event_request_id: string | null
          feedback_summary: string | null
          final_report_url: string | null
          id: string
          improvement_suggestions: Json | null
          lessons_learned: Json | null
          objective_achieved: boolean | null
          objective_achievement_notes: string | null
          overall_rating: number | null
          photo_gallery: Json | null
          recommendations: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string | null
          submitted_by: string | null
          total_actual_cost: number | null
          updated_at: string
          variance_percentage: number | null
          variance_reasons: string | null
          vendor_evaluations: Json | null
        }
        Insert: {
          actual_attendees?: number | null
          actual_costs?: Json | null
          attachments?: Json | null
          attendee_satisfaction_score?: number | null
          attendees_variance?: number | null
          budget_variance?: number | null
          created_at?: string
          created_by?: string | null
          evaluation_number: string
          event_plan_id?: string | null
          event_request_id?: string | null
          feedback_summary?: string | null
          final_report_url?: string | null
          id?: string
          improvement_suggestions?: Json | null
          lessons_learned?: Json | null
          objective_achieved?: boolean | null
          objective_achievement_notes?: string | null
          overall_rating?: number | null
          photo_gallery?: Json | null
          recommendations?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          total_actual_cost?: number | null
          updated_at?: string
          variance_percentage?: number | null
          variance_reasons?: string | null
          vendor_evaluations?: Json | null
        }
        Update: {
          actual_attendees?: number | null
          actual_costs?: Json | null
          attachments?: Json | null
          attendee_satisfaction_score?: number | null
          attendees_variance?: number | null
          budget_variance?: number | null
          created_at?: string
          created_by?: string | null
          evaluation_number?: string
          event_plan_id?: string | null
          event_request_id?: string | null
          feedback_summary?: string | null
          final_report_url?: string | null
          id?: string
          improvement_suggestions?: Json | null
          lessons_learned?: Json | null
          objective_achieved?: boolean | null
          objective_achievement_notes?: string | null
          overall_rating?: number | null
          photo_gallery?: Json | null
          recommendations?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          total_actual_cost?: number | null
          updated_at?: string
          variance_percentage?: number | null
          variance_reasons?: string | null
          vendor_evaluations?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "event_evaluations_event_plan_id_fkey"
            columns: ["event_plan_id"]
            isOneToOne: false
            referencedRelation: "event_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_evaluations_event_request_id_fkey"
            columns: ["event_request_id"]
            isOneToOne: false
            referencedRelation: "event_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      event_form_records: {
        Row: {
          created_at: string
          department: string | null
          details: Json | null
          event_date: string | null
          event_name: string | null
          form_code: string
          id: string
          location: string | null
          notes: string | null
          priority: string | null
          requester: string | null
          status: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          department?: string | null
          details?: Json | null
          event_date?: string | null
          event_name?: string | null
          form_code: string
          id?: string
          location?: string | null
          notes?: string | null
          priority?: string | null
          requester?: string | null
          status?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          department?: string | null
          details?: Json | null
          event_date?: string | null
          event_name?: string | null
          form_code?: string
          id?: string
          location?: string | null
          notes?: string | null
          priority?: string | null
          requester?: string | null
          status?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      event_operations: {
        Row: {
          actual_end_time: string | null
          actual_start_time: string | null
          assigned_to: string | null
          attachments: Json | null
          checklist: Json | null
          created_at: string
          created_by: string | null
          description: string | null
          equipment_list: Json | null
          event_plan_id: string | null
          event_request_id: string | null
          id: string
          issues: Json | null
          location: string | null
          materials_list: Json | null
          notes: string | null
          operation_number: string
          operation_type: string
          progress_percentage: number | null
          scheduled_date: string
          scheduled_time: string | null
          status: string
          team_members: Json | null
          title: string
          updated_at: string
        }
        Insert: {
          actual_end_time?: string | null
          actual_start_time?: string | null
          assigned_to?: string | null
          attachments?: Json | null
          checklist?: Json | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          equipment_list?: Json | null
          event_plan_id?: string | null
          event_request_id?: string | null
          id?: string
          issues?: Json | null
          location?: string | null
          materials_list?: Json | null
          notes?: string | null
          operation_number: string
          operation_type: string
          progress_percentage?: number | null
          scheduled_date: string
          scheduled_time?: string | null
          status?: string
          team_members?: Json | null
          title: string
          updated_at?: string
        }
        Update: {
          actual_end_time?: string | null
          actual_start_time?: string | null
          assigned_to?: string | null
          attachments?: Json | null
          checklist?: Json | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          equipment_list?: Json | null
          event_plan_id?: string | null
          event_request_id?: string | null
          id?: string
          issues?: Json | null
          location?: string | null
          materials_list?: Json | null
          notes?: string | null
          operation_number?: string
          operation_type?: string
          progress_percentage?: number | null
          scheduled_date?: string
          scheduled_time?: string | null
          status?: string
          team_members?: Json | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_operations_event_plan_id_fkey"
            columns: ["event_plan_id"]
            isOneToOne: false
            referencedRelation: "event_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_operations_event_request_id_fkey"
            columns: ["event_request_id"]
            isOneToOne: false
            referencedRelation: "event_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      event_plans: {
        Row: {
          approval_date: string | null
          approval_status: string | null
          approved_budget: number | null
          approved_by: string | null
          attachments: Json | null
          contingency_plans: string | null
          coordinator_name: string | null
          coordinator_phone: string | null
          cost_items: Json | null
          created_at: string
          created_by: string | null
          estimated_total: number | null
          event_date: string
          event_request_id: string | null
          id: string
          notes: string | null
          plan_number: string
          resources: Json | null
          risks: Json | null
          schedule: Json | null
          status: string
          team_members: Json | null
          title: string
          updated_at: string
          venue: string | null
          venue_address: string | null
        }
        Insert: {
          approval_date?: string | null
          approval_status?: string | null
          approved_budget?: number | null
          approved_by?: string | null
          attachments?: Json | null
          contingency_plans?: string | null
          coordinator_name?: string | null
          coordinator_phone?: string | null
          cost_items?: Json | null
          created_at?: string
          created_by?: string | null
          estimated_total?: number | null
          event_date: string
          event_request_id?: string | null
          id?: string
          notes?: string | null
          plan_number: string
          resources?: Json | null
          risks?: Json | null
          schedule?: Json | null
          status?: string
          team_members?: Json | null
          title: string
          updated_at?: string
          venue?: string | null
          venue_address?: string | null
        }
        Update: {
          approval_date?: string | null
          approval_status?: string | null
          approved_budget?: number | null
          approved_by?: string | null
          attachments?: Json | null
          contingency_plans?: string | null
          coordinator_name?: string | null
          coordinator_phone?: string | null
          cost_items?: Json | null
          created_at?: string
          created_by?: string | null
          estimated_total?: number | null
          event_date?: string
          event_request_id?: string | null
          id?: string
          notes?: string | null
          plan_number?: string
          resources?: Json | null
          risks?: Json | null
          schedule?: Json | null
          status?: string
          team_members?: Json | null
          title?: string
          updated_at?: string
          venue?: string | null
          venue_address?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_plans_event_request_id_fkey"
            columns: ["event_request_id"]
            isOneToOne: false
            referencedRelation: "event_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      event_purchases: {
        Row: {
          amount: number
          approval_date: string | null
          approved_by: string | null
          attachments: Json | null
          budget_code: string | null
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          event_plan_id: string | null
          event_request_id: string | null
          id: string
          invoice_date: string | null
          invoice_number: string | null
          notes: string | null
          purchase_number: string
          requested_by: string | null
          status: string
          updated_at: string
          vendor: string | null
        }
        Insert: {
          amount?: number
          approval_date?: string | null
          approved_by?: string | null
          attachments?: Json | null
          budget_code?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_plan_id?: string | null
          event_request_id?: string | null
          id?: string
          invoice_date?: string | null
          invoice_number?: string | null
          notes?: string | null
          purchase_number: string
          requested_by?: string | null
          status?: string
          updated_at?: string
          vendor?: string | null
        }
        Update: {
          amount?: number
          approval_date?: string | null
          approved_by?: string | null
          attachments?: Json | null
          budget_code?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_plan_id?: string | null
          event_request_id?: string | null
          id?: string
          invoice_date?: string | null
          invoice_number?: string | null
          notes?: string | null
          purchase_number?: string
          requested_by?: string | null
          status?: string
          updated_at?: string
          vendor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_purchases_event_plan_id_fkey"
            columns: ["event_plan_id"]
            isOneToOne: false
            referencedRelation: "event_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_purchases_event_request_id_fkey"
            columns: ["event_request_id"]
            isOneToOne: false
            referencedRelation: "event_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      event_requests: {
        Row: {
          approval_date: string | null
          approval_status: string | null
          approved_by: string | null
          attachments: Json | null
          created_at: string
          created_by: string | null
          department: string | null
          description: string | null
          duration_days: number | null
          end_time: string | null
          estimated_budget: number | null
          event_date: string
          event_type: string
          expected_attendees: number | null
          id: string
          objective: string | null
          preferred_venue: string | null
          priority: string | null
          rejection_reason: string | null
          request_number: string
          requested_by: string
          requester_email: string | null
          requester_phone: string | null
          requires_accommodation: boolean | null
          requires_equipment: boolean | null
          requires_hospitality: boolean | null
          requires_transportation: boolean | null
          special_requirements: string | null
          start_time: string | null
          status: string
          target_audience: string | null
          title: string
          updated_at: string
          venue_type: string | null
        }
        Insert: {
          approval_date?: string | null
          approval_status?: string | null
          approved_by?: string | null
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          department?: string | null
          description?: string | null
          duration_days?: number | null
          end_time?: string | null
          estimated_budget?: number | null
          event_date: string
          event_type?: string
          expected_attendees?: number | null
          id?: string
          objective?: string | null
          preferred_venue?: string | null
          priority?: string | null
          rejection_reason?: string | null
          request_number: string
          requested_by: string
          requester_email?: string | null
          requester_phone?: string | null
          requires_accommodation?: boolean | null
          requires_equipment?: boolean | null
          requires_hospitality?: boolean | null
          requires_transportation?: boolean | null
          special_requirements?: string | null
          start_time?: string | null
          status?: string
          target_audience?: string | null
          title: string
          updated_at?: string
          venue_type?: string | null
        }
        Update: {
          approval_date?: string | null
          approval_status?: string | null
          approved_by?: string | null
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          department?: string | null
          description?: string | null
          duration_days?: number | null
          end_time?: string | null
          estimated_budget?: number | null
          event_date?: string
          event_type?: string
          expected_attendees?: number | null
          id?: string
          objective?: string | null
          preferred_venue?: string | null
          priority?: string | null
          rejection_reason?: string | null
          request_number?: string
          requested_by?: string
          requester_email?: string | null
          requester_phone?: string | null
          requires_accommodation?: boolean | null
          requires_equipment?: boolean | null
          requires_hospitality?: boolean | null
          requires_transportation?: boolean | null
          special_requirements?: string | null
          start_time?: string | null
          status?: string
          target_audience?: string | null
          title?: string
          updated_at?: string
          venue_type?: string | null
        }
        Relationships: []
      }
      facilities: {
        Row: {
          address: string | null
          area_sqm: number | null
          built_up_area: number | null
          condition: string | null
          construction_year: number | null
          contacts: Json | null
          created_at: string
          documents: Json | null
          facility_location: Json | null
          floors: number | null
          gps_coords: string | null
          id: string
          land_area: number | null
          last_inspection: string | null
          location: string | null
          manager: string | null
          monthly_operating_cost: number | null
          name: string
          next_inspection: string | null
          notes: string | null
          occupancy_rate: number | null
          rooms: Json | null
          status: string
          systems: string[] | null
          type: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          area_sqm?: number | null
          built_up_area?: number | null
          condition?: string | null
          construction_year?: number | null
          contacts?: Json | null
          created_at?: string
          documents?: Json | null
          facility_location?: Json | null
          floors?: number | null
          gps_coords?: string | null
          id?: string
          land_area?: number | null
          last_inspection?: string | null
          location?: string | null
          manager?: string | null
          monthly_operating_cost?: number | null
          name: string
          next_inspection?: string | null
          notes?: string | null
          occupancy_rate?: number | null
          rooms?: Json | null
          status?: string
          systems?: string[] | null
          type?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          area_sqm?: number | null
          built_up_area?: number | null
          condition?: string | null
          construction_year?: number | null
          contacts?: Json | null
          created_at?: string
          documents?: Json | null
          facility_location?: Json | null
          floors?: number | null
          gps_coords?: string | null
          id?: string
          land_area?: number | null
          last_inspection?: string | null
          location?: string | null
          manager?: string | null
          monthly_operating_cost?: number | null
          name?: string
          next_inspection?: string | null
          notes?: string | null
          occupancy_rate?: number | null
          rooms?: Json | null
          status?: string
          systems?: string[] | null
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      facility_audit_trail: {
        Row: {
          action: string
          approved_by: string | null
          created_at: string
          entity_id: string | null
          entity_name: string | null
          id: string
          ip_address: string | null
          module: string
          new_value: Json | null
          notes: string | null
          old_value: Json | null
          performed_by: string | null
          performed_by_role: string | null
          session_id: string | null
          timestamp: string
        }
        Insert: {
          action: string
          approved_by?: string | null
          created_at?: string
          entity_id?: string | null
          entity_name?: string | null
          id?: string
          ip_address?: string | null
          module: string
          new_value?: Json | null
          notes?: string | null
          old_value?: Json | null
          performed_by?: string | null
          performed_by_role?: string | null
          session_id?: string | null
          timestamp?: string
        }
        Update: {
          action?: string
          approved_by?: string | null
          created_at?: string
          entity_id?: string | null
          entity_name?: string | null
          id?: string
          ip_address?: string | null
          module?: string
          new_value?: Json | null
          notes?: string | null
          old_value?: Json | null
          performed_by?: string | null
          performed_by_role?: string | null
          session_id?: string | null
          timestamp?: string
        }
        Relationships: []
      }
      facility_tickets: {
        Row: {
          actual_completion_date: string | null
          approved_at: string | null
          approved_by: string | null
          assigned_team: string | null
          assigned_to: string | null
          category: string | null
          closure_notes: string | null
          created_at: string
          date_time: string | null
          description: string | null
          escalated_at: string | null
          escalated_to: string | null
          escalation_level: number | null
          escalation_reason: string | null
          estimated_completion_date: string | null
          facility: string | null
          form_number: string | null
          id: string
          images: string[] | null
          impact: string | null
          impact_scope: string | null
          is_escalated: boolean | null
          location_detail: string | null
          notes: string | null
          priority: string
          received_at: string | null
          received_by: string | null
          related_wo: string | null
          reported_at: string | null
          reported_by: string | null
          reporter_department: string | null
          reporter_employee_id: string | null
          reporter_phone: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          satisfaction_rating: number | null
          source: string | null
          status: string
          title: string
          updated_at: string
          workflow_step: string | null
        }
        Insert: {
          actual_completion_date?: string | null
          approved_at?: string | null
          approved_by?: string | null
          assigned_team?: string | null
          assigned_to?: string | null
          category?: string | null
          closure_notes?: string | null
          created_at?: string
          date_time?: string | null
          description?: string | null
          escalated_at?: string | null
          escalated_to?: string | null
          escalation_level?: number | null
          escalation_reason?: string | null
          estimated_completion_date?: string | null
          facility?: string | null
          form_number?: string | null
          id?: string
          images?: string[] | null
          impact?: string | null
          impact_scope?: string | null
          is_escalated?: boolean | null
          location_detail?: string | null
          notes?: string | null
          priority?: string
          received_at?: string | null
          received_by?: string | null
          related_wo?: string | null
          reported_at?: string | null
          reported_by?: string | null
          reporter_department?: string | null
          reporter_employee_id?: string | null
          reporter_phone?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          satisfaction_rating?: number | null
          source?: string | null
          status?: string
          title: string
          updated_at?: string
          workflow_step?: string | null
        }
        Update: {
          actual_completion_date?: string | null
          approved_at?: string | null
          approved_by?: string | null
          assigned_team?: string | null
          assigned_to?: string | null
          category?: string | null
          closure_notes?: string | null
          created_at?: string
          date_time?: string | null
          description?: string | null
          escalated_at?: string | null
          escalated_to?: string | null
          escalation_level?: number | null
          escalation_reason?: string | null
          estimated_completion_date?: string | null
          facility?: string | null
          form_number?: string | null
          id?: string
          images?: string[] | null
          impact?: string | null
          impact_scope?: string | null
          is_escalated?: boolean | null
          location_detail?: string | null
          notes?: string | null
          priority?: string
          received_at?: string | null
          received_by?: string | null
          related_wo?: string | null
          reported_at?: string | null
          reported_by?: string | null
          reporter_department?: string | null
          reporter_employee_id?: string | null
          reporter_phone?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          satisfaction_rating?: number | null
          source?: string | null
          status?: string
          title?: string
          updated_at?: string
          workflow_step?: string | null
        }
        Relationships: []
      }
      facility_vendors: {
        Row: {
          address: string | null
          avg_response_time: number | null
          bank_info: Json | null
          category: string | null
          city: string | null
          classification: string | null
          complaints: number | null
          completed_jobs: number | null
          contact_person: string | null
          contract_end: string | null
          contract_start: string | null
          contract_value: number | null
          cr_number: string | null
          created_at: string
          documents: Json | null
          email: string | null
          id: string
          name: string
          name_en: string | null
          notes: string | null
          payment_terms: string | null
          phone: string | null
          rating: number | null
          secondary_contact: string | null
          secondary_email: string | null
          secondary_phone: string | null
          service_scope: string[] | null
          sla_resolution: number | null
          sla_response: number | null
          status: string
          tax_number: string | null
          updated_at: string
          website: string | null
        }
        Insert: {
          address?: string | null
          avg_response_time?: number | null
          bank_info?: Json | null
          category?: string | null
          city?: string | null
          classification?: string | null
          complaints?: number | null
          completed_jobs?: number | null
          contact_person?: string | null
          contract_end?: string | null
          contract_start?: string | null
          contract_value?: number | null
          cr_number?: string | null
          created_at?: string
          documents?: Json | null
          email?: string | null
          id?: string
          name: string
          name_en?: string | null
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          rating?: number | null
          secondary_contact?: string | null
          secondary_email?: string | null
          secondary_phone?: string | null
          service_scope?: string[] | null
          sla_resolution?: number | null
          sla_response?: number | null
          status?: string
          tax_number?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          avg_response_time?: number | null
          bank_info?: Json | null
          category?: string | null
          city?: string | null
          classification?: string | null
          complaints?: number | null
          completed_jobs?: number | null
          contact_person?: string | null
          contract_end?: string | null
          contract_start?: string | null
          contract_value?: number | null
          cr_number?: string | null
          created_at?: string
          documents?: Json | null
          email?: string | null
          id?: string
          name?: string
          name_en?: string | null
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          rating?: number | null
          secondary_contact?: string | null
          secondary_email?: string | null
          secondary_phone?: string | null
          service_scope?: string[] | null
          sla_resolution?: number | null
          sla_response?: number | null
          status?: string
          tax_number?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      facility_work_orders: {
        Row: {
          actual_cost: number | null
          after_notes: string | null
          assigned_to: string | null
          before_notes: string | null
          category: string | null
          closed_at: string | null
          completed_at: string | null
          corrective_action: string | null
          created_at: string
          description: string | null
          estimated_cost: number | null
          facility: string | null
          id: string
          is_repeat_failure: boolean | null
          location_detail: string | null
          materials_used: Json | null
          priority: string
          repeat_count: number | null
          root_cause: string | null
          safety_checks: Json | null
          sla_level: string | null
          sla_resolution_time: number | null
          sla_response_time: number | null
          started_at: string | null
          status: string
          team: string | null
          test_result: string | null
          ticket_id: string | null
          title: string
          type: string | null
          updated_at: string
        }
        Insert: {
          actual_cost?: number | null
          after_notes?: string | null
          assigned_to?: string | null
          before_notes?: string | null
          category?: string | null
          closed_at?: string | null
          completed_at?: string | null
          corrective_action?: string | null
          created_at?: string
          description?: string | null
          estimated_cost?: number | null
          facility?: string | null
          id?: string
          is_repeat_failure?: boolean | null
          location_detail?: string | null
          materials_used?: Json | null
          priority?: string
          repeat_count?: number | null
          root_cause?: string | null
          safety_checks?: Json | null
          sla_level?: string | null
          sla_resolution_time?: number | null
          sla_response_time?: number | null
          started_at?: string | null
          status?: string
          team?: string | null
          test_result?: string | null
          ticket_id?: string | null
          title: string
          type?: string | null
          updated_at?: string
        }
        Update: {
          actual_cost?: number | null
          after_notes?: string | null
          assigned_to?: string | null
          before_notes?: string | null
          category?: string | null
          closed_at?: string | null
          completed_at?: string | null
          corrective_action?: string | null
          created_at?: string
          description?: string | null
          estimated_cost?: number | null
          facility?: string | null
          id?: string
          is_repeat_failure?: boolean | null
          location_detail?: string | null
          materials_used?: Json | null
          priority?: string
          repeat_count?: number | null
          root_cause?: string | null
          safety_checks?: Json | null
          sla_level?: string | null
          sla_resolution_time?: number | null
          sla_response_time?: number | null
          started_at?: string | null
          status?: string
          team?: string | null
          test_result?: string | null
          ticket_id?: string | null
          title?: string
          type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "facility_work_orders_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "facility_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      fire_equipment: {
        Row: {
          created_at: string
          equipment_id: string | null
          expiry_date: string | null
          facility: string | null
          id: string
          last_inspection: string | null
          location: string | null
          next_inspection: string | null
          notes: string | null
          status: string | null
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          equipment_id?: string | null
          expiry_date?: string | null
          facility?: string | null
          id?: string
          last_inspection?: string | null
          location?: string | null
          next_inspection?: string | null
          notes?: string | null
          status?: string | null
          type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          equipment_id?: string | null
          expiry_date?: string | null
          facility?: string | null
          id?: string
          last_inspection?: string | null
          location?: string | null
          next_inspection?: string | null
          notes?: string | null
          status?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      fleet_definitions: {
        Row: {
          category: string
          code: string | null
          created_at: string
          id: string
          is_active: boolean
          name: string
          name_en: string | null
          notes: string | null
          priority: string | null
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          category: string
          code?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          name_en?: string | null
          notes?: string | null
          priority?: string | null
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          category?: string
          code?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          name_en?: string | null
          notes?: string | null
          priority?: string | null
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      fuel_cards: {
        Row: {
          activation_date: string | null
          card_number: string
          created_at: string
          created_by: string | null
          current_balance: number
          driver: string
          expiry_date: string | null
          fuel_company: string
          id: string
          monthly_limit: number
          notes: string | null
          plate_number: string | null
          status: string
          updated_at: string
          vehicle: string
        }
        Insert: {
          activation_date?: string | null
          card_number: string
          created_at?: string
          created_by?: string | null
          current_balance?: number
          driver: string
          expiry_date?: string | null
          fuel_company?: string
          id?: string
          monthly_limit?: number
          notes?: string | null
          plate_number?: string | null
          status?: string
          updated_at?: string
          vehicle: string
        }
        Update: {
          activation_date?: string | null
          card_number?: string
          created_at?: string
          created_by?: string | null
          current_balance?: number
          driver?: string
          expiry_date?: string | null
          fuel_company?: string
          id?: string
          monthly_limit?: number
          notes?: string | null
          plate_number?: string | null
          status?: string
          updated_at?: string
          vehicle?: string
        }
        Relationships: []
      }
      fuel_fillings: {
        Row: {
          attachments: Json | null
          card_id: string | null
          created_at: string
          created_by: string | null
          driver: string
          efficiency_km_per_liter: number | null
          filling_date: string
          filling_number: string
          filling_time: string | null
          fuel_type: string | null
          id: string
          linked_movement_id: string | null
          notes: string | null
          odometer_reading: number | null
          plate_number: string | null
          quantity_liters: number
          station_location: string | null
          station_name: string | null
          total_cost: number
          unit_price: number | null
          updated_at: string
          vehicle: string
          vehicle_id: string | null
        }
        Insert: {
          attachments?: Json | null
          card_id?: string | null
          created_at?: string
          created_by?: string | null
          driver: string
          efficiency_km_per_liter?: number | null
          filling_date?: string
          filling_number: string
          filling_time?: string | null
          fuel_type?: string | null
          id?: string
          linked_movement_id?: string | null
          notes?: string | null
          odometer_reading?: number | null
          plate_number?: string | null
          quantity_liters?: number
          station_location?: string | null
          station_name?: string | null
          total_cost?: number
          unit_price?: number | null
          updated_at?: string
          vehicle: string
          vehicle_id?: string | null
        }
        Update: {
          attachments?: Json | null
          card_id?: string | null
          created_at?: string
          created_by?: string | null
          driver?: string
          efficiency_km_per_liter?: number | null
          filling_date?: string
          filling_number?: string
          filling_time?: string | null
          fuel_type?: string | null
          id?: string
          linked_movement_id?: string | null
          notes?: string | null
          odometer_reading?: number | null
          plate_number?: string | null
          quantity_liters?: number
          station_location?: string | null
          station_name?: string | null
          total_cost?: number
          unit_price?: number | null
          updated_at?: string
          vehicle?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fuel_fillings_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "fuel_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuel_fillings_linked_movement_id_fkey"
            columns: ["linked_movement_id"]
            isOneToOne: false
            referencedRelation: "vehicle_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuel_fillings_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      fuel_recharges: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          attachments: Json | null
          card_ids: Json | null
          cards_count: number
          created_at: string
          created_by: string | null
          executed_at: string | null
          executed_by: string | null
          fuel_company: string
          id: string
          invoice_number: string | null
          notes: string | null
          recharge_date: string
          recharge_number: string
          requested_by: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          attachments?: Json | null
          card_ids?: Json | null
          cards_count?: number
          created_at?: string
          created_by?: string | null
          executed_at?: string | null
          executed_by?: string | null
          fuel_company: string
          id?: string
          invoice_number?: string | null
          notes?: string | null
          recharge_date?: string
          recharge_number: string
          requested_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          attachments?: Json | null
          card_ids?: Json | null
          cards_count?: number
          created_at?: string
          created_by?: string | null
          executed_at?: string | null
          executed_by?: string | null
          fuel_company?: string
          id?: string
          invoice_number?: string | null
          notes?: string | null
          recharge_date?: string
          recharge_number?: string
          requested_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      goods_receipts: {
        Row: {
          attachments: Json | null
          created_at: string
          created_by: string | null
          grn_number: string
          id: string
          inspected_by: string | null
          inspection_date: string | null
          inspection_notes: string | null
          inspection_status: string | null
          items: Json | null
          notes: string | null
          po_id: string | null
          receipt_date: string
          received_by: string | null
          status: string
          updated_at: string
          vendor: string
          warehouse: string | null
        }
        Insert: {
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          grn_number: string
          id?: string
          inspected_by?: string | null
          inspection_date?: string | null
          inspection_notes?: string | null
          inspection_status?: string | null
          items?: Json | null
          notes?: string | null
          po_id?: string | null
          receipt_date?: string
          received_by?: string | null
          status?: string
          updated_at?: string
          vendor: string
          warehouse?: string | null
        }
        Update: {
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          grn_number?: string
          id?: string
          inspected_by?: string | null
          inspection_date?: string | null
          inspection_notes?: string | null
          inspection_status?: string | null
          items?: Json | null
          notes?: string | null
          po_id?: string | null
          receipt_date?: string
          received_by?: string | null
          status?: string
          updated_at?: string
          vendor?: string
          warehouse?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "goods_receipts_po_id_fkey"
            columns: ["po_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      hospitality_checks: {
        Row: {
          area: string | null
          cleaning_items: Json | null
          created_at: string | null
          date: string | null
          facility: string | null
          hospitality_items: Json | null
          id: string
          inspector: string | null
          notes: string | null
          overall_score: number | null
          ref_number: string | null
          updated_at: string | null
        }
        Insert: {
          area?: string | null
          cleaning_items?: Json | null
          created_at?: string | null
          date?: string | null
          facility?: string | null
          hospitality_items?: Json | null
          id?: string
          inspector?: string | null
          notes?: string | null
          overall_score?: number | null
          ref_number?: string | null
          updated_at?: string | null
        }
        Update: {
          area?: string | null
          cleaning_items?: Json | null
          created_at?: string | null
          date?: string | null
          facility?: string | null
          hospitality_items?: Json | null
          id?: string
          inspector?: string | null
          notes?: string | null
          overall_score?: number | null
          ref_number?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      hospitality_requests: {
        Row: {
          actual_cost: number | null
          assigned_to: string | null
          booking_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          delivery_date: string
          delivery_location: string | null
          delivery_time: string | null
          estimated_cost: number | null
          feedback: string | null
          id: string
          items: Json | null
          quantity_persons: number | null
          rating: number | null
          request_number: string
          request_type: string
          special_instructions: string | null
          status: string
          updated_at: string
        }
        Insert: {
          actual_cost?: number | null
          assigned_to?: string | null
          booking_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          delivery_date?: string
          delivery_location?: string | null
          delivery_time?: string | null
          estimated_cost?: number | null
          feedback?: string | null
          id?: string
          items?: Json | null
          quantity_persons?: number | null
          rating?: number | null
          request_number: string
          request_type?: string
          special_instructions?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          actual_cost?: number | null
          assigned_to?: string | null
          booking_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          delivery_date?: string
          delivery_location?: string | null
          delivery_time?: string | null
          estimated_cost?: number | null
          feedback?: string | null
          id?: string
          items?: Json | null
          quantity_persons?: number | null
          rating?: number | null
          request_number?: string
          request_type?: string
          special_instructions?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospitality_requests_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "room_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      incident_reports: {
        Row: {
          approvals: Json | null
          attachments: string[] | null
          closed_date: string | null
          corrective_actions: Json | null
          created_at: string
          damage_cost: number | null
          description: string | null
          facility: string | null
          id: string
          immediate_action: string | null
          incident_date: string | null
          incident_time: string | null
          incident_type: string | null
          injured_person: string | null
          injured_persons: Json | null
          injury_type: string | null
          investigation_status: string | null
          investigator: string | null
          location: string | null
          location_detail: string | null
          notes: string | null
          preventive_measures: string | null
          preventive_recommendation: string | null
          property_damage: string | null
          report_number: string | null
          reported_at: string | null
          reported_by: string | null
          reporter: string | null
          root_cause: string | null
          severity: string | null
          status: string | null
          title: string
          updated_at: string
          witnesses: string[] | null
        }
        Insert: {
          approvals?: Json | null
          attachments?: string[] | null
          closed_date?: string | null
          corrective_actions?: Json | null
          created_at?: string
          damage_cost?: number | null
          description?: string | null
          facility?: string | null
          id?: string
          immediate_action?: string | null
          incident_date?: string | null
          incident_time?: string | null
          incident_type?: string | null
          injured_person?: string | null
          injured_persons?: Json | null
          injury_type?: string | null
          investigation_status?: string | null
          investigator?: string | null
          location?: string | null
          location_detail?: string | null
          notes?: string | null
          preventive_measures?: string | null
          preventive_recommendation?: string | null
          property_damage?: string | null
          report_number?: string | null
          reported_at?: string | null
          reported_by?: string | null
          reporter?: string | null
          root_cause?: string | null
          severity?: string | null
          status?: string | null
          title: string
          updated_at?: string
          witnesses?: string[] | null
        }
        Update: {
          approvals?: Json | null
          attachments?: string[] | null
          closed_date?: string | null
          corrective_actions?: Json | null
          created_at?: string
          damage_cost?: number | null
          description?: string | null
          facility?: string | null
          id?: string
          immediate_action?: string | null
          incident_date?: string | null
          incident_time?: string | null
          incident_type?: string | null
          injured_person?: string | null
          injured_persons?: Json | null
          injury_type?: string | null
          investigation_status?: string | null
          investigator?: string | null
          location?: string | null
          location_detail?: string | null
          notes?: string | null
          preventive_measures?: string | null
          preventive_recommendation?: string | null
          property_damage?: string | null
          report_number?: string | null
          reported_at?: string | null
          reported_by?: string | null
          reporter?: string | null
          root_cause?: string | null
          severity?: string | null
          status?: string | null
          title?: string
          updated_at?: string
          witnesses?: string[] | null
        }
        Relationships: []
      }
      insurance_claims: {
        Row: {
          approved_amount: number | null
          attachments: Json | null
          claim_amount: number | null
          claim_date: string
          claim_number: string
          created_at: string
          id: string
          incident_date: string | null
          incident_description: string | null
          insurance_id: string
          resolution_date: string | null
          resolution_notes: string | null
          status: string
          updated_at: string
        }
        Insert: {
          approved_amount?: number | null
          attachments?: Json | null
          claim_amount?: number | null
          claim_date?: string
          claim_number: string
          created_at?: string
          id?: string
          incident_date?: string | null
          incident_description?: string | null
          insurance_id: string
          resolution_date?: string | null
          resolution_notes?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          approved_amount?: number | null
          attachments?: Json | null
          claim_amount?: number | null
          claim_date?: string
          claim_number?: string
          created_at?: string
          id?: string
          incident_date?: string | null
          incident_description?: string | null
          insurance_id?: string
          resolution_date?: string | null
          resolution_notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "insurance_claims_insurance_id_fkey"
            columns: ["insurance_id"]
            isOneToOne: false
            referencedRelation: "asset_insurance"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_items: {
        Row: {
          category: string
          condition: string
          costing_method: string | null
          created_at: string
          current_stock: number
          demand_variability: number | null
          expiry_date: string | null
          id: string
          is_critical: boolean | null
          last_dispensed: string | null
          last_received: string | null
          last_stocktake_qty: number | null
          lead_time_days: number | null
          max_level: number
          min_level: number
          moq: number | null
          name: string
          preferred_vendor: string | null
          reorder_point: number
          sku: string
          status: string
          unit: string
          unit_cost: number | null
          updated_at: string
          warehouse_id: string | null
        }
        Insert: {
          category?: string
          condition?: string
          costing_method?: string | null
          created_at?: string
          current_stock?: number
          demand_variability?: number | null
          expiry_date?: string | null
          id?: string
          is_critical?: boolean | null
          last_dispensed?: string | null
          last_received?: string | null
          last_stocktake_qty?: number | null
          lead_time_days?: number | null
          max_level?: number
          min_level?: number
          moq?: number | null
          name: string
          preferred_vendor?: string | null
          reorder_point?: number
          sku: string
          status?: string
          unit?: string
          unit_cost?: number | null
          updated_at?: string
          warehouse_id?: string | null
        }
        Update: {
          category?: string
          condition?: string
          costing_method?: string | null
          created_at?: string
          current_stock?: number
          demand_variability?: number | null
          expiry_date?: string | null
          id?: string
          is_critical?: boolean | null
          last_dispensed?: string | null
          last_received?: string | null
          last_stocktake_qty?: number | null
          lead_time_days?: number | null
          max_level?: number
          min_level?: number
          moq?: number | null
          name?: string
          preferred_vendor?: string | null
          reorder_point?: number
          sku?: string
          status?: string
          unit?: string
          unit_cost?: number | null
          updated_at?: string
          warehouse_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      it_change_requests: {
        Row: {
          actual_end: string | null
          actual_start: string | null
          affected_systems: string[] | null
          approval_date: string | null
          approver: string | null
          assigned_to: string | null
          category: string
          change_number: string
          change_type: string
          created_at: string
          department: string | null
          description: string | null
          id: string
          impact_analysis: string | null
          implementation_notes: string | null
          notes: string | null
          planned_end: string | null
          planned_start: string | null
          post_review: string | null
          priority: string
          requester: string | null
          risk_level: string
          rollback_plan: string | null
          status: string
          testing_notes: string | null
          title: string
          updated_at: string
        }
        Insert: {
          actual_end?: string | null
          actual_start?: string | null
          affected_systems?: string[] | null
          approval_date?: string | null
          approver?: string | null
          assigned_to?: string | null
          category?: string
          change_number?: string
          change_type?: string
          created_at?: string
          department?: string | null
          description?: string | null
          id?: string
          impact_analysis?: string | null
          implementation_notes?: string | null
          notes?: string | null
          planned_end?: string | null
          planned_start?: string | null
          post_review?: string | null
          priority?: string
          requester?: string | null
          risk_level?: string
          rollback_plan?: string | null
          status?: string
          testing_notes?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          actual_end?: string | null
          actual_start?: string | null
          affected_systems?: string[] | null
          approval_date?: string | null
          approver?: string | null
          assigned_to?: string | null
          category?: string
          change_number?: string
          change_type?: string
          created_at?: string
          department?: string | null
          description?: string | null
          id?: string
          impact_analysis?: string | null
          implementation_notes?: string | null
          notes?: string | null
          planned_end?: string | null
          planned_start?: string | null
          post_review?: string | null
          priority?: string
          requester?: string | null
          risk_level?: string
          rollback_plan?: string | null
          status?: string
          testing_notes?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      it_custody_alerts: {
        Row: {
          alert_type: string
          created_at: string | null
          due_date: string | null
          id: string
          is_dismissed: boolean | null
          is_read: boolean | null
          message: string | null
          request_id: string | null
          severity: string | null
          title: string
        }
        Insert: {
          alert_type?: string
          created_at?: string | null
          due_date?: string | null
          id?: string
          is_dismissed?: boolean | null
          is_read?: boolean | null
          message?: string | null
          request_id?: string | null
          severity?: string | null
          title: string
        }
        Update: {
          alert_type?: string
          created_at?: string | null
          due_date?: string | null
          id?: string
          is_dismissed?: boolean | null
          is_read?: boolean | null
          message?: string | null
          request_id?: string | null
          severity?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "it_custody_alerts_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "it_equipment_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      it_dev_requests: {
        Row: {
          actual_hours: number | null
          assigned_to: string | null
          attachments: Json | null
          business_justification: string | null
          created_at: string
          department: string | null
          description: string | null
          estimated_hours: number | null
          expected_benefits: string | null
          id: string
          linked_project_id: string | null
          notes: string | null
          priority: string
          request_number: string
          request_type: string | null
          requester: string
          review_date: string | null
          review_notes: string | null
          reviewed_by: string | null
          status: string
          system_name: string | null
          technical_requirements: string | null
          title: string
          updated_at: string
        }
        Insert: {
          actual_hours?: number | null
          assigned_to?: string | null
          attachments?: Json | null
          business_justification?: string | null
          created_at?: string
          department?: string | null
          description?: string | null
          estimated_hours?: number | null
          expected_benefits?: string | null
          id?: string
          linked_project_id?: string | null
          notes?: string | null
          priority?: string
          request_number?: string
          request_type?: string | null
          requester: string
          review_date?: string | null
          review_notes?: string | null
          reviewed_by?: string | null
          status?: string
          system_name?: string | null
          technical_requirements?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          actual_hours?: number | null
          assigned_to?: string | null
          attachments?: Json | null
          business_justification?: string | null
          created_at?: string
          department?: string | null
          description?: string | null
          estimated_hours?: number | null
          expected_benefits?: string | null
          id?: string
          linked_project_id?: string | null
          notes?: string | null
          priority?: string
          request_number?: string
          request_type?: string | null
          requester?: string
          review_date?: string | null
          review_notes?: string | null
          reviewed_by?: string | null
          status?: string
          system_name?: string | null
          technical_requirements?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "it_dev_requests_linked_project_id_fkey"
            columns: ["linked_project_id"]
            isOneToOne: false
            referencedRelation: "it_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      it_equipment: {
        Row: {
          assignee: string | null
          assignee_id: string | null
          barcode: string | null
          brand: string | null
          building: string | null
          category: string
          condition: string | null
          created_at: string
          department: string | null
          equipment_number: string
          floor: string | null
          id: string
          image_url: string | null
          ip_address: string | null
          is_active: boolean | null
          location: string | null
          mac_address: string | null
          model: string | null
          name: string
          name_en: string | null
          notes: string | null
          os: string | null
          purchase_cost: number | null
          purchase_date: string | null
          room: string | null
          serial_number: string | null
          specs: Json | null
          status: string
          supplier: string | null
          updated_at: string
          warranty_end: string | null
          warranty_start: string | null
        }
        Insert: {
          assignee?: string | null
          assignee_id?: string | null
          barcode?: string | null
          brand?: string | null
          building?: string | null
          category?: string
          condition?: string | null
          created_at?: string
          department?: string | null
          equipment_number?: string
          floor?: string | null
          id?: string
          image_url?: string | null
          ip_address?: string | null
          is_active?: boolean | null
          location?: string | null
          mac_address?: string | null
          model?: string | null
          name: string
          name_en?: string | null
          notes?: string | null
          os?: string | null
          purchase_cost?: number | null
          purchase_date?: string | null
          room?: string | null
          serial_number?: string | null
          specs?: Json | null
          status?: string
          supplier?: string | null
          updated_at?: string
          warranty_end?: string | null
          warranty_start?: string | null
        }
        Update: {
          assignee?: string | null
          assignee_id?: string | null
          barcode?: string | null
          brand?: string | null
          building?: string | null
          category?: string
          condition?: string | null
          created_at?: string
          department?: string | null
          equipment_number?: string
          floor?: string | null
          id?: string
          image_url?: string | null
          ip_address?: string | null
          is_active?: boolean | null
          location?: string | null
          mac_address?: string | null
          model?: string | null
          name?: string
          name_en?: string | null
          notes?: string | null
          os?: string | null
          purchase_cost?: number | null
          purchase_date?: string | null
          room?: string | null
          serial_number?: string | null
          specs?: Json | null
          status?: string
          supplier?: string | null
          updated_at?: string
          warranty_end?: string | null
          warranty_start?: string | null
        }
        Relationships: []
      }
      it_equipment_requests: {
        Row: {
          approval_notes: string | null
          approved_at: string | null
          approved_by: string | null
          approved_cost: number | null
          assigned_to: string | null
          attachments: Json | null
          category: string | null
          created_at: string
          delivery_date: string | null
          department: string | null
          description: string | null
          estimated_cost: number | null
          id: string
          justification: string | null
          linked_pr_id: string | null
          notes: string | null
          priority: string | null
          provision_method: string | null
          quantity: number | null
          rejection_reason: string | null
          request_number: string
          requester: string | null
          specs: Json | null
          status: string | null
          technical_review: string | null
          technical_review_date: string | null
          technical_reviewer: string | null
          title: string
          updated_at: string
          vendor: string | null
        }
        Insert: {
          approval_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          approved_cost?: number | null
          assigned_to?: string | null
          attachments?: Json | null
          category?: string | null
          created_at?: string
          delivery_date?: string | null
          department?: string | null
          description?: string | null
          estimated_cost?: number | null
          id?: string
          justification?: string | null
          linked_pr_id?: string | null
          notes?: string | null
          priority?: string | null
          provision_method?: string | null
          quantity?: number | null
          rejection_reason?: string | null
          request_number?: string
          requester?: string | null
          specs?: Json | null
          status?: string | null
          technical_review?: string | null
          technical_review_date?: string | null
          technical_reviewer?: string | null
          title: string
          updated_at?: string
          vendor?: string | null
        }
        Update: {
          approval_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          approved_cost?: number | null
          assigned_to?: string | null
          attachments?: Json | null
          category?: string | null
          created_at?: string
          delivery_date?: string | null
          department?: string | null
          description?: string | null
          estimated_cost?: number | null
          id?: string
          justification?: string | null
          linked_pr_id?: string | null
          notes?: string | null
          priority?: string | null
          provision_method?: string | null
          quantity?: number | null
          rejection_reason?: string | null
          request_number?: string
          requester?: string | null
          specs?: Json | null
          status?: string | null
          technical_review?: string | null
          technical_review_date?: string | null
          technical_reviewer?: string | null
          title?: string
          updated_at?: string
          vendor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "it_equipment_requests_linked_pr_id_fkey"
            columns: ["linked_pr_id"]
            isOneToOne: false
            referencedRelation: "purchase_requisitions"
            referencedColumns: ["id"]
          },
        ]
      }
      it_inventory_campaigns: {
        Row: {
          assigned_to: string | null
          campaign_date: string
          campaign_number: string
          created_at: string
          department: string | null
          description: string | null
          end_date: string | null
          id: string
          location: string | null
          match_percentage: number | null
          matched_items: number | null
          mismatched_items: number | null
          missing_items: number | null
          name: string
          notes: string | null
          scope: string | null
          start_date: string | null
          status: string
          surplus_items: number | null
          total_items: number | null
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          campaign_date?: string
          campaign_number?: string
          created_at?: string
          department?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          location?: string | null
          match_percentage?: number | null
          matched_items?: number | null
          mismatched_items?: number | null
          missing_items?: number | null
          name: string
          notes?: string | null
          scope?: string | null
          start_date?: string | null
          status?: string
          surplus_items?: number | null
          total_items?: number | null
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          campaign_date?: string
          campaign_number?: string
          created_at?: string
          department?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          location?: string | null
          match_percentage?: number | null
          matched_items?: number | null
          mismatched_items?: number | null
          missing_items?: number | null
          name?: string
          notes?: string | null
          scope?: string | null
          start_date?: string | null
          status?: string
          surplus_items?: number | null
          total_items?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      it_inventory_items: {
        Row: {
          actual_custodian: string | null
          actual_location: string | null
          actual_status: string | null
          asset_number: string | null
          barcode: string | null
          campaign_id: string
          condition: string | null
          created_at: string
          device_category: string | null
          device_name: string
          discrepancy_notes: string | null
          discrepancy_type: string | null
          expected_custodian: string | null
          expected_location: string | null
          expected_status: string | null
          id: string
          match_status: string | null
          notes: string | null
          serial_number: string | null
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          actual_custodian?: string | null
          actual_location?: string | null
          actual_status?: string | null
          asset_number?: string | null
          barcode?: string | null
          campaign_id: string
          condition?: string | null
          created_at?: string
          device_category?: string | null
          device_name: string
          discrepancy_notes?: string | null
          discrepancy_type?: string | null
          expected_custodian?: string | null
          expected_location?: string | null
          expected_status?: string | null
          id?: string
          match_status?: string | null
          notes?: string | null
          serial_number?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          actual_custodian?: string | null
          actual_location?: string | null
          actual_status?: string | null
          asset_number?: string | null
          barcode?: string | null
          campaign_id?: string
          condition?: string | null
          created_at?: string
          device_category?: string | null
          device_name?: string
          discrepancy_notes?: string | null
          discrepancy_type?: string | null
          expected_custodian?: string | null
          expected_location?: string | null
          expected_status?: string | null
          id?: string
          match_status?: string | null
          notes?: string | null
          serial_number?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "it_inventory_items_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "it_inventory_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      it_knowledge_base: {
        Row: {
          article_number: string
          attachments: Json | null
          author: string | null
          category: string
          content: string | null
          created_at: string
          device_category: string | null
          helpful_count: number | null
          id: string
          related_ticket_id: string | null
          solution_summary: string | null
          status: string
          tags: string[] | null
          title: string
          updated_at: string
          views_count: number | null
        }
        Insert: {
          article_number?: string
          attachments?: Json | null
          author?: string | null
          category?: string
          content?: string | null
          created_at?: string
          device_category?: string | null
          helpful_count?: number | null
          id?: string
          related_ticket_id?: string | null
          solution_summary?: string | null
          status?: string
          tags?: string[] | null
          title: string
          updated_at?: string
          views_count?: number | null
        }
        Update: {
          article_number?: string
          attachments?: Json | null
          author?: string | null
          category?: string
          content?: string | null
          created_at?: string
          device_category?: string | null
          helpful_count?: number | null
          id?: string
          related_ticket_id?: string | null
          solution_summary?: string | null
          status?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
          views_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "it_knowledge_base_related_ticket_id_fkey"
            columns: ["related_ticket_id"]
            isOneToOne: false
            referencedRelation: "it_support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      it_maintenance_operations: {
        Row: {
          actual_cost: number | null
          assigned_to: string | null
          attachments: Json | null
          completed_at: string | null
          created_at: string
          description: string | null
          device_category: string | null
          device_name: string | null
          diagnosis: string | null
          estimated_cost: number | null
          id: string
          maintenance_date: string | null
          maintenance_source: string | null
          notes: string | null
          operation_number: string
          operation_type: string
          parts_used: Json | null
          plan_id: string | null
          priority: string
          serial_number: string | null
          solution: string | null
          started_at: string | null
          status: string
          ticket_id: string | null
          title: string
          updated_at: string
          verification_parts: Json | null
          work_hours: number | null
        }
        Insert: {
          actual_cost?: number | null
          assigned_to?: string | null
          attachments?: Json | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          device_category?: string | null
          device_name?: string | null
          diagnosis?: string | null
          estimated_cost?: number | null
          id?: string
          maintenance_date?: string | null
          maintenance_source?: string | null
          notes?: string | null
          operation_number?: string
          operation_type?: string
          parts_used?: Json | null
          plan_id?: string | null
          priority?: string
          serial_number?: string | null
          solution?: string | null
          started_at?: string | null
          status?: string
          ticket_id?: string | null
          title: string
          updated_at?: string
          verification_parts?: Json | null
          work_hours?: number | null
        }
        Update: {
          actual_cost?: number | null
          assigned_to?: string | null
          attachments?: Json | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          device_category?: string | null
          device_name?: string | null
          diagnosis?: string | null
          estimated_cost?: number | null
          id?: string
          maintenance_date?: string | null
          maintenance_source?: string | null
          notes?: string | null
          operation_number?: string
          operation_type?: string
          parts_used?: Json | null
          plan_id?: string | null
          priority?: string
          serial_number?: string | null
          solution?: string | null
          started_at?: string | null
          status?: string
          ticket_id?: string | null
          title?: string
          updated_at?: string
          verification_parts?: Json | null
          work_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "it_maintenance_operations_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "it_maintenance_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      it_maintenance_plans: {
        Row: {
          assigned_to: string | null
          checklist: Json | null
          created_at: string
          department: string | null
          description: string | null
          device_category: string
          devices: Json | null
          estimated_duration_hours: number | null
          frequency: string
          id: string
          last_executed: string | null
          location: string | null
          monthly_schedule: Json | null
          next_due_date: string | null
          notes: string | null
          plan_number: string
          priority: string
          status: string
          title: string
          updated_at: string
          year: string | null
        }
        Insert: {
          assigned_to?: string | null
          checklist?: Json | null
          created_at?: string
          department?: string | null
          description?: string | null
          device_category?: string
          devices?: Json | null
          estimated_duration_hours?: number | null
          frequency?: string
          id?: string
          last_executed?: string | null
          location?: string | null
          monthly_schedule?: Json | null
          next_due_date?: string | null
          notes?: string | null
          plan_number?: string
          priority?: string
          status?: string
          title: string
          updated_at?: string
          year?: string | null
        }
        Update: {
          assigned_to?: string | null
          checklist?: Json | null
          created_at?: string
          department?: string | null
          description?: string | null
          device_category?: string
          devices?: Json | null
          estimated_duration_hours?: number | null
          frequency?: string
          id?: string
          last_executed?: string | null
          location?: string | null
          monthly_schedule?: Json | null
          next_due_date?: string | null
          notes?: string | null
          plan_number?: string
          priority?: string
          status?: string
          title?: string
          updated_at?: string
          year?: string | null
        }
        Relationships: []
      }
      it_project_approvals: {
        Row: {
          approval_date: string | null
          approval_number: string
          approver_name: string | null
          approver_title: string | null
          created_at: string | null
          decision: string
          directives: string | null
          id: string
          notes: string | null
          project_id: string
          rejection_reasons: string | null
          signature: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          approval_date?: string | null
          approval_number?: string
          approver_name?: string | null
          approver_title?: string | null
          created_at?: string | null
          decision?: string
          directives?: string | null
          id?: string
          notes?: string | null
          project_id: string
          rejection_reasons?: string | null
          signature?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          approval_date?: string | null
          approval_number?: string
          approver_name?: string | null
          approver_title?: string | null
          created_at?: string | null
          decision?: string
          directives?: string | null
          id?: string
          notes?: string | null
          project_id?: string
          rejection_reasons?: string | null
          signature?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "it_project_approvals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "it_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      it_project_awards: {
        Row: {
          approval_date: string | null
          approved_by: string | null
          award_date: string | null
          award_number: string
          company_name: string
          company_response: string | null
          contract_duration: string | null
          contract_value: number | null
          created_at: string
          id: string
          notes: string | null
          notification_date: string | null
          notification_method: string | null
          payment_terms: string | null
          project_id: string | null
          scope_of_work: string | null
          status: string | null
          terms_and_conditions: string | null
          updated_at: string
        }
        Insert: {
          approval_date?: string | null
          approved_by?: string | null
          award_date?: string | null
          award_number?: string
          company_name: string
          company_response?: string | null
          contract_duration?: string | null
          contract_value?: number | null
          created_at?: string
          id?: string
          notes?: string | null
          notification_date?: string | null
          notification_method?: string | null
          payment_terms?: string | null
          project_id?: string | null
          scope_of_work?: string | null
          status?: string | null
          terms_and_conditions?: string | null
          updated_at?: string
        }
        Update: {
          approval_date?: string | null
          approved_by?: string | null
          award_date?: string | null
          award_number?: string
          company_name?: string
          company_response?: string | null
          contract_duration?: string | null
          contract_value?: number | null
          created_at?: string
          id?: string
          notes?: string | null
          notification_date?: string | null
          notification_method?: string | null
          payment_terms?: string | null
          project_id?: string | null
          scope_of_work?: string | null
          status?: string | null
          terms_and_conditions?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "it_project_awards_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "it_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      it_project_consultations: {
        Row: {
          company_name: string
          consultation_date: string | null
          consultation_number: string
          consultation_summary: string | null
          contact_person: string | null
          created_at: string
          email: string | null
          estimated_cost: number | null
          id: string
          notes: string | null
          phone: string | null
          project_id: string | null
          rating: string | null
          recommendations: string | null
          specialization: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          company_name: string
          consultation_date?: string | null
          consultation_number?: string
          consultation_summary?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          estimated_cost?: number | null
          id?: string
          notes?: string | null
          phone?: string | null
          project_id?: string | null
          rating?: string | null
          recommendations?: string | null
          specialization?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          company_name?: string
          consultation_date?: string | null
          consultation_number?: string
          consultation_summary?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          estimated_cost?: number | null
          id?: string
          notes?: string | null
          phone?: string | null
          project_id?: string | null
          rating?: string | null
          recommendations?: string | null
          specialization?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "it_project_consultations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "it_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      it_project_followups: {
        Row: {
          actions_taken: string | null
          completion_percent: number | null
          created_at: string | null
          followup_date: string | null
          followup_number: string
          id: string
          issues: string | null
          milestone: string | null
          next_steps: string | null
          notes: string | null
          project_id: string
          responsible: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          actions_taken?: string | null
          completion_percent?: number | null
          created_at?: string | null
          followup_date?: string | null
          followup_number?: string
          id?: string
          issues?: string | null
          milestone?: string | null
          next_steps?: string | null
          notes?: string | null
          project_id: string
          responsible?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          actions_taken?: string | null
          completion_percent?: number | null
          created_at?: string | null
          followup_date?: string | null
          followup_number?: string
          id?: string
          issues?: string | null
          milestone?: string | null
          next_steps?: string | null
          notes?: string | null
          project_id?: string
          responsible?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "it_project_followups_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "it_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      it_project_handovers: {
        Row: {
          approved_by: string | null
          approved_date: string | null
          attachments: Json | null
          authority_name: string | null
          authority_title: string | null
          closed_at: string | null
          closed_by: string | null
          created_at: string | null
          department: string | null
          dev_request_id: string | null
          developer_company: string | null
          developer_delivery_date: string | null
          evaluated_by: string | null
          evaluation_notes: string | null
          evaluation_score: number | null
          execution_duration: string | null
          handover_date: string | null
          handover_number: string
          handover_type: string | null
          id: string
          it_manager: string | null
          items: Json | null
          member_evaluations: Json | null
          notes: string | null
          project_id: string | null
          source_type: string | null
          status: string | null
          team_signatures: Json | null
          tech_officer: string | null
          testing_date: string | null
          testing_notes: string | null
          testing_result: string | null
          training_attendees: Json | null
          training_date: string | null
          training_duration: string | null
          training_location: string | null
          updated_at: string | null
          workflow_history: Json | null
          workflow_stage: string | null
        }
        Insert: {
          approved_by?: string | null
          approved_date?: string | null
          attachments?: Json | null
          authority_name?: string | null
          authority_title?: string | null
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string | null
          department?: string | null
          dev_request_id?: string | null
          developer_company?: string | null
          developer_delivery_date?: string | null
          evaluated_by?: string | null
          evaluation_notes?: string | null
          evaluation_score?: number | null
          execution_duration?: string | null
          handover_date?: string | null
          handover_number?: string
          handover_type?: string | null
          id?: string
          it_manager?: string | null
          items?: Json | null
          member_evaluations?: Json | null
          notes?: string | null
          project_id?: string | null
          source_type?: string | null
          status?: string | null
          team_signatures?: Json | null
          tech_officer?: string | null
          testing_date?: string | null
          testing_notes?: string | null
          testing_result?: string | null
          training_attendees?: Json | null
          training_date?: string | null
          training_duration?: string | null
          training_location?: string | null
          updated_at?: string | null
          workflow_history?: Json | null
          workflow_stage?: string | null
        }
        Update: {
          approved_by?: string | null
          approved_date?: string | null
          attachments?: Json | null
          authority_name?: string | null
          authority_title?: string | null
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string | null
          department?: string | null
          dev_request_id?: string | null
          developer_company?: string | null
          developer_delivery_date?: string | null
          evaluated_by?: string | null
          evaluation_notes?: string | null
          evaluation_score?: number | null
          execution_duration?: string | null
          handover_date?: string | null
          handover_number?: string
          handover_type?: string | null
          id?: string
          it_manager?: string | null
          items?: Json | null
          member_evaluations?: Json | null
          notes?: string | null
          project_id?: string | null
          source_type?: string | null
          status?: string | null
          team_signatures?: Json | null
          tech_officer?: string | null
          testing_date?: string | null
          testing_notes?: string | null
          testing_result?: string | null
          training_attendees?: Json | null
          training_date?: string | null
          training_duration?: string | null
          training_location?: string | null
          updated_at?: string | null
          workflow_history?: Json | null
          workflow_stage?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "it_project_handovers_dev_request_id_fkey"
            columns: ["dev_request_id"]
            isOneToOne: false
            referencedRelation: "it_dev_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "it_project_handovers_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "it_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      it_project_proposal_analysis: {
        Row: {
          analysis_date: string | null
          analysis_number: string
          analyst_name: string | null
          company_name: string
          created_at: string
          delivery_time: string | null
          financial_offer: number | null
          financial_score: number | null
          id: string
          notes: string | null
          project_id: string | null
          recommendation: string | null
          status: string | null
          strengths: string | null
          technical_score: number | null
          total_score: number | null
          updated_at: string
          warranty_period: string | null
          weaknesses: string | null
        }
        Insert: {
          analysis_date?: string | null
          analysis_number?: string
          analyst_name?: string | null
          company_name: string
          created_at?: string
          delivery_time?: string | null
          financial_offer?: number | null
          financial_score?: number | null
          id?: string
          notes?: string | null
          project_id?: string | null
          recommendation?: string | null
          status?: string | null
          strengths?: string | null
          technical_score?: number | null
          total_score?: number | null
          updated_at?: string
          warranty_period?: string | null
          weaknesses?: string | null
        }
        Update: {
          analysis_date?: string | null
          analysis_number?: string
          analyst_name?: string | null
          company_name?: string
          created_at?: string
          delivery_time?: string | null
          financial_offer?: number | null
          financial_score?: number | null
          id?: string
          notes?: string | null
          project_id?: string | null
          recommendation?: string | null
          status?: string | null
          strengths?: string | null
          technical_score?: number | null
          total_score?: number | null
          updated_at?: string
          warranty_period?: string | null
          weaknesses?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "it_project_proposal_analysis_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "it_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      it_project_reviews: {
        Row: {
          created_at: string | null
          definition_notes: string | null
          description_notes: string | null
          id: string
          opinion_notes: string | null
          project_definition: string | null
          project_description: string | null
          project_id: string
          project_timeline: string | null
          review_date: string | null
          review_number: string
          reviewer_name: string | null
          reviewer_title: string | null
          signature: string | null
          status: string | null
          technical_opinion: string | null
          timeline_notes: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          definition_notes?: string | null
          description_notes?: string | null
          id?: string
          opinion_notes?: string | null
          project_definition?: string | null
          project_description?: string | null
          project_id: string
          project_timeline?: string | null
          review_date?: string | null
          review_number?: string
          reviewer_name?: string | null
          reviewer_title?: string | null
          signature?: string | null
          status?: string | null
          technical_opinion?: string | null
          timeline_notes?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          definition_notes?: string | null
          description_notes?: string | null
          id?: string
          opinion_notes?: string | null
          project_definition?: string | null
          project_description?: string | null
          project_id?: string
          project_timeline?: string | null
          review_date?: string | null
          review_number?: string
          reviewer_name?: string | null
          reviewer_title?: string | null
          signature?: string | null
          status?: string | null
          technical_opinion?: string | null
          timeline_notes?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "it_project_reviews_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "it_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      it_project_rfqs: {
        Row: {
          attachments: Json | null
          company_name: string
          contact_person: string | null
          created_at: string | null
          deadline: string | null
          email: string | null
          financial_offer: number | null
          id: string
          notes: string | null
          phone: string | null
          project_id: string
          rfq_number: string
          sent_date: string | null
          status: string | null
          technical_score: number | null
          technical_specs: string | null
          updated_at: string | null
        }
        Insert: {
          attachments?: Json | null
          company_name: string
          contact_person?: string | null
          created_at?: string | null
          deadline?: string | null
          email?: string | null
          financial_offer?: number | null
          id?: string
          notes?: string | null
          phone?: string | null
          project_id: string
          rfq_number?: string
          sent_date?: string | null
          status?: string | null
          technical_score?: number | null
          technical_specs?: string | null
          updated_at?: string | null
        }
        Update: {
          attachments?: Json | null
          company_name?: string
          contact_person?: string | null
          created_at?: string | null
          deadline?: string | null
          email?: string | null
          financial_offer?: number | null
          id?: string
          notes?: string | null
          phone?: string | null
          project_id?: string
          rfq_number?: string
          sent_date?: string | null
          status?: string | null
          technical_score?: number | null
          technical_specs?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "it_project_rfqs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "it_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      it_project_specs: {
        Row: {
          created_at: string
          description: string | null
          functional_requirements: string | null
          id: string
          integration_requirements: string | null
          notes: string | null
          performance_criteria: string | null
          preparation_date: string | null
          prepared_by: string | null
          project_id: string | null
          reviewed_by: string | null
          security_requirements: string | null
          spec_number: string
          status: string | null
          technical_requirements: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          functional_requirements?: string | null
          id?: string
          integration_requirements?: string | null
          notes?: string | null
          performance_criteria?: string | null
          preparation_date?: string | null
          prepared_by?: string | null
          project_id?: string | null
          reviewed_by?: string | null
          security_requirements?: string | null
          spec_number?: string
          status?: string | null
          technical_requirements?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          functional_requirements?: string | null
          id?: string
          integration_requirements?: string | null
          notes?: string | null
          performance_criteria?: string | null
          preparation_date?: string | null
          prepared_by?: string | null
          project_id?: string | null
          reviewed_by?: string | null
          security_requirements?: string | null
          spec_number?: string
          status?: string | null
          technical_requirements?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "it_project_specs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "it_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      it_projects: {
        Row: {
          actual_end_date: string | null
          approval_date: string | null
          approval_status: string | null
          approved_by: string | null
          attachments: Json | null
          budget: number | null
          category: string | null
          created_at: string
          deliverables: string | null
          description: string | null
          end_date: string | null
          id: string
          kpis: string | null
          name: string
          notes: string | null
          objectives: string | null
          phases: Json | null
          priority: string
          progress: number
          project_manager: string | null
          project_number: string
          proposed_team: Json | null
          risks: string | null
          scope: string | null
          spent: number | null
          start_date: string | null
          status: string
          strategic_goal: string | null
          team: string | null
          technical_review: Json | null
          updated_at: string
          workflow_stage: string | null
        }
        Insert: {
          actual_end_date?: string | null
          approval_date?: string | null
          approval_status?: string | null
          approved_by?: string | null
          attachments?: Json | null
          budget?: number | null
          category?: string | null
          created_at?: string
          deliverables?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          kpis?: string | null
          name: string
          notes?: string | null
          objectives?: string | null
          phases?: Json | null
          priority?: string
          progress?: number
          project_manager?: string | null
          project_number?: string
          proposed_team?: Json | null
          risks?: string | null
          scope?: string | null
          spent?: number | null
          start_date?: string | null
          status?: string
          strategic_goal?: string | null
          team?: string | null
          technical_review?: Json | null
          updated_at?: string
          workflow_stage?: string | null
        }
        Update: {
          actual_end_date?: string | null
          approval_date?: string | null
          approval_status?: string | null
          approved_by?: string | null
          attachments?: Json | null
          budget?: number | null
          category?: string | null
          created_at?: string
          deliverables?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          kpis?: string | null
          name?: string
          notes?: string | null
          objectives?: string | null
          phases?: Json | null
          priority?: string
          progress?: number
          project_manager?: string | null
          project_number?: string
          proposed_team?: Json | null
          risks?: string | null
          scope?: string | null
          spent?: number | null
          start_date?: string | null
          status?: string
          strategic_goal?: string | null
          team?: string | null
          technical_review?: Json | null
          updated_at?: string
          workflow_stage?: string | null
        }
        Relationships: []
      }
      it_support_tickets: {
        Row: {
          assignee: string | null
          category: string
          closed_at: string | null
          closed_by: string | null
          closure_notes: string | null
          closure_reason: string | null
          created_at: string
          department: string | null
          description: string | null
          equipment_id: string | null
          id: string
          notes: string | null
          priority: string
          requester: string | null
          requester_phone: string | null
          resolution_time: number | null
          resolved_at: string | null
          response_time: number | null
          sla_hours: number | null
          status: string
          ticket_number: string
          title: string
          updated_at: string
        }
        Insert: {
          assignee?: string | null
          category?: string
          closed_at?: string | null
          closed_by?: string | null
          closure_notes?: string | null
          closure_reason?: string | null
          created_at?: string
          department?: string | null
          description?: string | null
          equipment_id?: string | null
          id?: string
          notes?: string | null
          priority?: string
          requester?: string | null
          requester_phone?: string | null
          resolution_time?: number | null
          resolved_at?: string | null
          response_time?: number | null
          sla_hours?: number | null
          status?: string
          ticket_number: string
          title: string
          updated_at?: string
        }
        Update: {
          assignee?: string | null
          category?: string
          closed_at?: string | null
          closed_by?: string | null
          closure_notes?: string | null
          closure_reason?: string | null
          created_at?: string
          department?: string | null
          description?: string | null
          equipment_id?: string | null
          id?: string
          notes?: string | null
          priority?: string
          requester?: string | null
          requester_phone?: string | null
          resolution_time?: number | null
          resolved_at?: string | null
          response_time?: number | null
          sla_hours?: number | null
          status?: string
          ticket_number?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "it_support_tickets_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "it_equipment"
            referencedColumns: ["id"]
          },
        ]
      }
      it_technician_reports: {
        Row: {
          actual_cost: number | null
          ai_analysis: string | null
          created_at: string
          diagnosis: string | null
          estimated_cost: number | null
          external_reference: string | null
          external_vendor: string | null
          id: string
          labor_hours: number | null
          preventive_recommendation: string | null
          root_cause: string | null
          solution_description: string | null
          solution_type: string
          spare_parts: Json | null
          status: string
          technician_name: string
          ticket_id: string
          updated_at: string
        }
        Insert: {
          actual_cost?: number | null
          ai_analysis?: string | null
          created_at?: string
          diagnosis?: string | null
          estimated_cost?: number | null
          external_reference?: string | null
          external_vendor?: string | null
          id?: string
          labor_hours?: number | null
          preventive_recommendation?: string | null
          root_cause?: string | null
          solution_description?: string | null
          solution_type?: string
          spare_parts?: Json | null
          status?: string
          technician_name: string
          ticket_id: string
          updated_at?: string
        }
        Update: {
          actual_cost?: number | null
          ai_analysis?: string | null
          created_at?: string
          diagnosis?: string | null
          estimated_cost?: number | null
          external_reference?: string | null
          external_vendor?: string | null
          id?: string
          labor_hours?: number | null
          preventive_recommendation?: string | null
          root_cause?: string | null
          solution_description?: string | null
          solution_type?: string
          spare_parts?: Json | null
          status?: string
          technician_name?: string
          ticket_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "it_technician_reports_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: true
            referencedRelation: "it_support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      it_ticket_attachments: {
        Row: {
          created_at: string | null
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string | null
          id: string
          ticket_id: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string | null
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          ticket_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string | null
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          ticket_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "it_ticket_attachments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "it_support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      it_ticket_ratings: {
        Row: {
          cooperation_rating: number | null
          created_at: string | null
          feedback: string | null
          id: string
          quality_rating: number | null
          rated_by: string | null
          rating: number
          ticket_id: string
          time_rating: number | null
        }
        Insert: {
          cooperation_rating?: number | null
          created_at?: string | null
          feedback?: string | null
          id?: string
          quality_rating?: number | null
          rated_by?: string | null
          rating: number
          ticket_id: string
          time_rating?: number | null
        }
        Update: {
          cooperation_rating?: number | null
          created_at?: string | null
          feedback?: string | null
          id?: string
          quality_rating?: number | null
          rated_by?: string | null
          rating?: number
          ticket_id?: string
          time_rating?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "it_ticket_ratings_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: true
            referencedRelation: "it_support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      it_ticket_replies: {
        Row: {
          attachment_name: string | null
          attachment_size: number | null
          attachment_type: string | null
          attachment_url: string | null
          created_at: string | null
          id: string
          is_internal: boolean | null
          message: string
          sender_name: string
          sender_role: string | null
          ticket_id: string
        }
        Insert: {
          attachment_name?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          attachment_url?: string | null
          created_at?: string | null
          id?: string
          is_internal?: boolean | null
          message: string
          sender_name: string
          sender_role?: string | null
          ticket_id: string
        }
        Update: {
          attachment_name?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          attachment_url?: string | null
          created_at?: string | null
          id?: string
          is_internal?: boolean | null
          message?: string
          sender_name?: string
          sender_role?: string | null
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "it_ticket_replies_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "it_support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      key_card_deliveries: {
        Row: {
          administration: string | null
          approvals: Json
          attachments: Json | null
          commitment_accepted: boolean | null
          condition_notes: string | null
          conditions: Json
          created_at: string
          date: string
          delivered_by: string | null
          department: string | null
          end_date: string | null
          facility: string | null
          id: string
          items: Json | null
          job_title: string | null
          key_count: number | null
          key_number: string | null
          linked_request_id: string | null
          location: string | null
          notes: string | null
          phone: string | null
          recipient_id: string
          recipient_name: string
          special_conditions: string | null
          start_date: string | null
          status: string
          temp_duration_days: number | null
          type: string
          updated_at: string
          usage_classification: string
          usage_reason: string | null
        }
        Insert: {
          administration?: string | null
          approvals?: Json
          attachments?: Json | null
          commitment_accepted?: boolean | null
          condition_notes?: string | null
          conditions?: Json
          created_at?: string
          date?: string
          delivered_by?: string | null
          department?: string | null
          end_date?: string | null
          facility?: string | null
          id: string
          items?: Json | null
          job_title?: string | null
          key_count?: number | null
          key_number?: string | null
          linked_request_id?: string | null
          location?: string | null
          notes?: string | null
          phone?: string | null
          recipient_id: string
          recipient_name: string
          special_conditions?: string | null
          start_date?: string | null
          status?: string
          temp_duration_days?: number | null
          type?: string
          updated_at?: string
          usage_classification?: string
          usage_reason?: string | null
        }
        Update: {
          administration?: string | null
          approvals?: Json
          attachments?: Json | null
          commitment_accepted?: boolean | null
          condition_notes?: string | null
          conditions?: Json
          created_at?: string
          date?: string
          delivered_by?: string | null
          department?: string | null
          end_date?: string | null
          facility?: string | null
          id?: string
          items?: Json | null
          job_title?: string | null
          key_count?: number | null
          key_number?: string | null
          linked_request_id?: string | null
          location?: string | null
          notes?: string | null
          phone?: string | null
          recipient_id?: string
          recipient_name?: string
          special_conditions?: string | null
          start_date?: string | null
          status?: string
          temp_duration_days?: number | null
          type?: string
          updated_at?: string
          usage_classification?: string
          usage_reason?: string | null
        }
        Relationships: []
      }
      key_card_requests: {
        Row: {
          administration: string | null
          approvals: Json
          attachments: Json | null
          commitment_accepted: boolean | null
          commitments: Json
          created_at: string
          date: string
          delivered_by: string | null
          delivered_date: string | null
          department: string | null
          details: string | null
          employee_id: string
          facility: string | null
          form_number: string
          id: string
          items: Json | null
          key_number: string | null
          location: string | null
          notes: string | null
          reason: string | null
          requester_name: string
          status: string
          subject: string
          temp_duration_days: number | null
          type: string
          updated_at: string
          usage_classification: string
        }
        Insert: {
          administration?: string | null
          approvals?: Json
          attachments?: Json | null
          commitment_accepted?: boolean | null
          commitments?: Json
          created_at?: string
          date?: string
          delivered_by?: string | null
          delivered_date?: string | null
          department?: string | null
          details?: string | null
          employee_id: string
          facility?: string | null
          form_number?: string
          id: string
          items?: Json | null
          key_number?: string | null
          location?: string | null
          notes?: string | null
          reason?: string | null
          requester_name: string
          status?: string
          subject: string
          temp_duration_days?: number | null
          type?: string
          updated_at?: string
          usage_classification?: string
        }
        Update: {
          administration?: string | null
          approvals?: Json
          attachments?: Json | null
          commitment_accepted?: boolean | null
          commitments?: Json
          created_at?: string
          date?: string
          delivered_by?: string | null
          delivered_date?: string | null
          department?: string | null
          details?: string | null
          employee_id?: string
          facility?: string | null
          form_number?: string
          id?: string
          items?: Json | null
          key_number?: string | null
          location?: string | null
          notes?: string | null
          reason?: string | null
          requester_name?: string
          status?: string
          subject?: string
          temp_duration_days?: number | null
          type?: string
          updated_at?: string
          usage_classification?: string
        }
        Relationships: []
      }
      key_card_returns: {
        Row: {
          attachments: Json | null
          created_at: string
          custodian: string | null
          department: string | null
          employee_id: string
          employee_name: string
          id: string
          linked_delivery_id: string | null
          notes: string | null
          number_of_items: number | null
          original_request_id: string | null
          return_date: string
          return_reason: string | null
          return_type: string
          status: string
          supervisor_approval: string | null
          updated_at: string
        }
        Insert: {
          attachments?: Json | null
          created_at?: string
          custodian?: string | null
          department?: string | null
          employee_id: string
          employee_name: string
          id: string
          linked_delivery_id?: string | null
          notes?: string | null
          number_of_items?: number | null
          original_request_id?: string | null
          return_date?: string
          return_reason?: string | null
          return_type?: string
          status?: string
          supervisor_approval?: string | null
          updated_at?: string
        }
        Update: {
          attachments?: Json | null
          created_at?: string
          custodian?: string | null
          department?: string | null
          employee_id?: string
          employee_name?: string
          id?: string
          linked_delivery_id?: string | null
          notes?: string | null
          number_of_items?: number | null
          original_request_id?: string | null
          return_date?: string
          return_reason?: string | null
          return_type?: string
          status?: string
          supervisor_approval?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      lease_contracts: {
        Row: {
          address: string | null
          annual_rent: number | null
          area_sqm: number | null
          auto_renew: boolean | null
          contract_number: string | null
          created_at: string
          end_date: string | null
          facility_name: string
          id: string
          landlord: string | null
          landlord_contact: string | null
          lease_type: string | null
          monthly_rent: number | null
          notes: string | null
          payment_frequency: string | null
          renewal_date: string | null
          start_date: string | null
          status: string | null
          updated_at: string
          usage: string | null
        }
        Insert: {
          address?: string | null
          annual_rent?: number | null
          area_sqm?: number | null
          auto_renew?: boolean | null
          contract_number?: string | null
          created_at?: string
          end_date?: string | null
          facility_name: string
          id?: string
          landlord?: string | null
          landlord_contact?: string | null
          lease_type?: string | null
          monthly_rent?: number | null
          notes?: string | null
          payment_frequency?: string | null
          renewal_date?: string | null
          start_date?: string | null
          status?: string | null
          updated_at?: string
          usage?: string | null
        }
        Update: {
          address?: string | null
          annual_rent?: number | null
          area_sqm?: number | null
          auto_renew?: boolean | null
          contract_number?: string | null
          created_at?: string
          end_date?: string | null
          facility_name?: string
          id?: string
          landlord?: string | null
          landlord_contact?: string | null
          lease_type?: string | null
          monthly_rent?: number | null
          notes?: string | null
          payment_frequency?: string | null
          renewal_date?: string | null
          start_date?: string | null
          status?: string | null
          updated_at?: string
          usage?: string | null
        }
        Relationships: []
      }
      maintenance_operation_comments: {
        Row: {
          author: string
          comment_type: string
          content: string
          created_at: string
          id: string
          is_internal: boolean
          metadata: Json | null
          operation_id: string
        }
        Insert: {
          author?: string
          comment_type?: string
          content: string
          created_at?: string
          id?: string
          is_internal?: boolean
          metadata?: Json | null
          operation_id: string
        }
        Update: {
          author?: string
          comment_type?: string
          content?: string
          created_at?: string
          id?: string
          is_internal?: boolean
          metadata?: Json | null
          operation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_operation_comments_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "it_maintenance_operations"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_approval_history: {
        Row: {
          approval_id: string
          archived_at: string
          attendee_name: string
          attendee_phone: string | null
          comments: string | null
          id: string
          meeting_id: string
          responded_at: string | null
          signature_data: string | null
          status: string
        }
        Insert: {
          approval_id: string
          archived_at?: string
          attendee_name: string
          attendee_phone?: string | null
          comments?: string | null
          id?: string
          meeting_id: string
          responded_at?: string | null
          signature_data?: string | null
          status: string
        }
        Update: {
          approval_id?: string
          archived_at?: string
          attendee_name?: string
          attendee_phone?: string | null
          comments?: string | null
          id?: string
          meeting_id?: string
          responded_at?: string | null
          signature_data?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_approval_history_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_approvals: {
        Row: {
          attendee_name: string
          attendee_phone: string | null
          comments: string | null
          created_at: string
          id: string
          meeting_id: string
          responded_at: string | null
          signature_data: string | null
          status: string
          token: string
        }
        Insert: {
          attendee_name: string
          attendee_phone?: string | null
          comments?: string | null
          created_at?: string
          id?: string
          meeting_id: string
          responded_at?: string | null
          signature_data?: string | null
          status?: string
          token: string
        }
        Update: {
          attendee_name?: string
          attendee_phone?: string | null
          comments?: string | null
          created_at?: string
          id?: string
          meeting_id?: string
          responded_at?: string | null
          signature_data?: string | null
          status?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_approvals_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_rooms: {
        Row: {
          amenities: Json | null
          capacity: number
          created_at: string
          equipment: Json | null
          facility: string
          floor: number
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          name_en: string | null
          notes: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amenities?: Json | null
          capacity?: number
          created_at?: string
          equipment?: Json | null
          facility?: string
          floor?: number
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          name_en?: string | null
          notes?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amenities?: Json | null
          capacity?: number
          created_at?: string
          equipment?: Json | null
          facility?: string
          floor?: number
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          name_en?: string | null
          notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      meetings: {
        Row: {
          agenda: string | null
          agenda_items: Json | null
          attendees: Json | null
          closing_notes: string | null
          code: string
          created_at: string
          created_by: string | null
          date: string
          decisions: Json | null
          id: string
          location: string | null
          meeting_type: string
          notes: string | null
          opening_notes: string | null
          status: string
          subject: string
          time_from: string | null
          time_to: string | null
          unit: string
          updated_at: string
        }
        Insert: {
          agenda?: string | null
          agenda_items?: Json | null
          attendees?: Json | null
          closing_notes?: string | null
          code: string
          created_at?: string
          created_by?: string | null
          date?: string
          decisions?: Json | null
          id?: string
          location?: string | null
          meeting_type?: string
          notes?: string | null
          opening_notes?: string | null
          status?: string
          subject: string
          time_from?: string | null
          time_to?: string | null
          unit: string
          updated_at?: string
        }
        Update: {
          agenda?: string | null
          agenda_items?: Json | null
          attendees?: Json | null
          closing_notes?: string | null
          code?: string
          created_at?: string
          created_by?: string | null
          date?: string
          decisions?: Json | null
          id?: string
          location?: string | null
          meeting_type?: string
          notes?: string | null
          opening_notes?: string | null
          status?: string
          subject?: string
          time_from?: string | null
          time_to?: string | null
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      mep_systems: {
        Row: {
          capacity: string | null
          condition: string | null
          created_at: string
          facility: string | null
          id: string
          install_date: string | null
          last_maintenance: string | null
          location_detail: string | null
          maintenance_history: Json | null
          manufacturer: string | null
          model: string | null
          name: string
          next_maintenance: string | null
          notes: string | null
          serial_number: string | null
          specifications: Json | null
          status: string | null
          system_code: string | null
          system_type: string | null
          updated_at: string
          warranty_end: string | null
        }
        Insert: {
          capacity?: string | null
          condition?: string | null
          created_at?: string
          facility?: string | null
          id?: string
          install_date?: string | null
          last_maintenance?: string | null
          location_detail?: string | null
          maintenance_history?: Json | null
          manufacturer?: string | null
          model?: string | null
          name: string
          next_maintenance?: string | null
          notes?: string | null
          serial_number?: string | null
          specifications?: Json | null
          status?: string | null
          system_code?: string | null
          system_type?: string | null
          updated_at?: string
          warranty_end?: string | null
        }
        Update: {
          capacity?: string | null
          condition?: string | null
          created_at?: string
          facility?: string | null
          id?: string
          install_date?: string | null
          last_maintenance?: string | null
          location_detail?: string | null
          maintenance_history?: Json | null
          manufacturer?: string | null
          model?: string | null
          name?: string
          next_maintenance?: string | null
          notes?: string | null
          serial_number?: string | null
          specifications?: Json | null
          status?: string | null
          system_code?: string | null
          system_type?: string | null
          updated_at?: string
          warranty_end?: string | null
        }
        Relationships: []
      }
      ncr_reports: {
        Row: {
          attachments: Json | null
          corrective_action: string | null
          created_at: string
          description: string
          grn_id: string | null
          id: string
          issue_type: string
          ncr_number: string
          notes: string | null
          po_id: string | null
          reported_by: string | null
          reported_date: string | null
          resolved_date: string | null
          severity: string | null
          status: string
          updated_at: string
          vendor: string
        }
        Insert: {
          attachments?: Json | null
          corrective_action?: string | null
          created_at?: string
          description: string
          grn_id?: string | null
          id?: string
          issue_type?: string
          ncr_number: string
          notes?: string | null
          po_id?: string | null
          reported_by?: string | null
          reported_date?: string | null
          resolved_date?: string | null
          severity?: string | null
          status?: string
          updated_at?: string
          vendor: string
        }
        Update: {
          attachments?: Json | null
          corrective_action?: string | null
          created_at?: string
          description?: string
          grn_id?: string | null
          id?: string
          issue_type?: string
          ncr_number?: string
          notes?: string | null
          po_id?: string | null
          reported_by?: string | null
          reported_date?: string | null
          resolved_date?: string | null
          severity?: string | null
          status?: string
          updated_at?: string
          vendor?: string
        }
        Relationships: [
          {
            foreignKeyName: "ncr_reports_grn_id_fkey"
            columns: ["grn_id"]
            isOneToOne: false
            referencedRelation: "goods_receipts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ncr_reports_po_id_fkey"
            columns: ["po_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      periodic_maintenance_executions: {
        Row: {
          attachments: Json | null
          created_at: string
          created_by: string | null
          execution_number: string
          grand_total: number | null
          id: string
          invoice_number: string | null
          items_performed: Json | null
          maintenance_type: string
          next_service_date: string | null
          next_service_km: number | null
          notes: string | null
          odometer_reading: number | null
          parts_used: Json | null
          plan_id: string | null
          plate_number: string | null
          quality_rating: number | null
          service_date: string
          status: string
          subtotal: number | null
          technician: string | null
          updated_at: string
          vat_amount: number | null
          vehicle_name: string
          workshop: string | null
        }
        Insert: {
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          execution_number: string
          grand_total?: number | null
          id?: string
          invoice_number?: string | null
          items_performed?: Json | null
          maintenance_type: string
          next_service_date?: string | null
          next_service_km?: number | null
          notes?: string | null
          odometer_reading?: number | null
          parts_used?: Json | null
          plan_id?: string | null
          plate_number?: string | null
          quality_rating?: number | null
          service_date?: string
          status?: string
          subtotal?: number | null
          technician?: string | null
          updated_at?: string
          vat_amount?: number | null
          vehicle_name: string
          workshop?: string | null
        }
        Update: {
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          execution_number?: string
          grand_total?: number | null
          id?: string
          invoice_number?: string | null
          items_performed?: Json | null
          maintenance_type?: string
          next_service_date?: string | null
          next_service_km?: number | null
          notes?: string | null
          odometer_reading?: number | null
          parts_used?: Json | null
          plan_id?: string | null
          plate_number?: string | null
          quality_rating?: number | null
          service_date?: string
          status?: string
          subtotal?: number | null
          technician?: string | null
          updated_at?: string
          vat_amount?: number | null
          vehicle_name?: string
          workshop?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "periodic_maintenance_executions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "periodic_maintenance_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      periodic_maintenance_plans: {
        Row: {
          created_at: string
          created_by: string | null
          estimated_cost: number | null
          id: string
          interval_hours: number | null
          interval_km: number | null
          interval_months: number | null
          last_service_date: string | null
          last_service_km: number | null
          maintenance_type: string
          next_service_date: string | null
          next_service_km: number | null
          notes: string | null
          plan_number: string
          plate_number: string | null
          priority: string | null
          schedule_type: string
          standard_items: Json | null
          status: string
          updated_at: string
          vehicle_name: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          estimated_cost?: number | null
          id?: string
          interval_hours?: number | null
          interval_km?: number | null
          interval_months?: number | null
          last_service_date?: string | null
          last_service_km?: number | null
          maintenance_type?: string
          next_service_date?: string | null
          next_service_km?: number | null
          notes?: string | null
          plan_number: string
          plate_number?: string | null
          priority?: string | null
          schedule_type?: string
          standard_items?: Json | null
          status?: string
          updated_at?: string
          vehicle_name: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          estimated_cost?: number | null
          id?: string
          interval_hours?: number | null
          interval_km?: number | null
          interval_months?: number | null
          last_service_date?: string | null
          last_service_km?: number | null
          maintenance_type?: string
          next_service_date?: string | null
          next_service_km?: number | null
          notes?: string | null
          plan_number?: string
          plate_number?: string | null
          priority?: string | null
          schedule_type?: string
          standard_items?: Json | null
          status?: string
          updated_at?: string
          vehicle_name?: string
        }
        Relationships: []
      }
      preventive_maintenance: {
        Row: {
          approvals: Json | null
          asset: string | null
          assigned_to: string | null
          category: string | null
          checklist: Json | null
          completion_percentage: number | null
          compliance: number | null
          created_at: string
          description: string | null
          estimated_duration: number | null
          execution_log: Json | null
          expected_parts: string[] | null
          facility: string | null
          form_number: string | null
          frequency: string | null
          id: string
          last_executed: string | null
          location_detail: string | null
          maintenance_type: string | null
          next_due: string | null
          notes: string | null
          period: string | null
          priority: string | null
          responsible_person: string | null
          safety_requirements: string[] | null
          spare_parts: string[] | null
          status: string
          title: string
          tools_required: string[] | null
          updated_at: string
          workflow_step: string | null
        }
        Insert: {
          approvals?: Json | null
          asset?: string | null
          assigned_to?: string | null
          category?: string | null
          checklist?: Json | null
          completion_percentage?: number | null
          compliance?: number | null
          created_at?: string
          description?: string | null
          estimated_duration?: number | null
          execution_log?: Json | null
          expected_parts?: string[] | null
          facility?: string | null
          form_number?: string | null
          frequency?: string | null
          id?: string
          last_executed?: string | null
          location_detail?: string | null
          maintenance_type?: string | null
          next_due?: string | null
          notes?: string | null
          period?: string | null
          priority?: string | null
          responsible_person?: string | null
          safety_requirements?: string[] | null
          spare_parts?: string[] | null
          status?: string
          title: string
          tools_required?: string[] | null
          updated_at?: string
          workflow_step?: string | null
        }
        Update: {
          approvals?: Json | null
          asset?: string | null
          assigned_to?: string | null
          category?: string | null
          checklist?: Json | null
          completion_percentage?: number | null
          compliance?: number | null
          created_at?: string
          description?: string | null
          estimated_duration?: number | null
          execution_log?: Json | null
          expected_parts?: string[] | null
          facility?: string | null
          form_number?: string | null
          frequency?: string | null
          id?: string
          last_executed?: string | null
          location_detail?: string | null
          maintenance_type?: string | null
          next_due?: string | null
          notes?: string | null
          period?: string | null
          priority?: string | null
          responsible_person?: string | null
          safety_requirements?: string[] | null
          spare_parts?: string[] | null
          status?: string
          title?: string
          tools_required?: string[] | null
          updated_at?: string
          workflow_step?: string | null
        }
        Relationships: []
      }
      procurement_approvals: {
        Row: {
          approver_name: string
          approver_role: string | null
          comments: string | null
          created_at: string
          decision_date: string | null
          entity_id: string
          entity_type: string
          id: string
          status: string
          step_order: number
        }
        Insert: {
          approver_name: string
          approver_role?: string | null
          comments?: string | null
          created_at?: string
          decision_date?: string | null
          entity_id: string
          entity_type: string
          id?: string
          status?: string
          step_order?: number
        }
        Update: {
          approver_name?: string
          approver_role?: string | null
          comments?: string | null
          created_at?: string
          decision_date?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          status?: string
          step_order?: number
        }
        Relationships: []
      }
      procurement_contracts: {
        Row: {
          attachments: Json | null
          auto_renew: boolean | null
          contact_email: string | null
          contact_person: string | null
          contact_phone: string | null
          contract_number: string
          contract_type: string | null
          created_at: string
          created_by: string | null
          currency: string | null
          end_date: string
          id: string
          notes: string | null
          payment_schedule: string | null
          renewal_type: string | null
          start_date: string
          status: string
          terms_conditions: string | null
          title: string
          total_value: number | null
          updated_at: string
          vendor: string
        }
        Insert: {
          attachments?: Json | null
          auto_renew?: boolean | null
          contact_email?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          contract_number: string
          contract_type?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          end_date: string
          id?: string
          notes?: string | null
          payment_schedule?: string | null
          renewal_type?: string | null
          start_date: string
          status?: string
          terms_conditions?: string | null
          title: string
          total_value?: number | null
          updated_at?: string
          vendor: string
        }
        Update: {
          attachments?: Json | null
          auto_renew?: boolean | null
          contact_email?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          contract_number?: string
          contract_type?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          end_date?: string
          id?: string
          notes?: string | null
          payment_schedule?: string | null
          renewal_type?: string | null
          start_date?: string
          status?: string
          terms_conditions?: string | null
          title?: string
          total_value?: number | null
          updated_at?: string
          vendor?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          department: string | null
          employee_id: string | null
          full_name: string | null
          id: string
          job_title: string | null
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          department?: string | null
          employee_id?: string | null
          full_name?: string | null
          id: string
          job_title?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          department?: string | null
          employee_id?: string | null
          full_name?: string | null
          id?: string
          job_title?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      purchase_orders: {
        Row: {
          approval_date: string | null
          approved_by: string | null
          attachments: Json | null
          created_at: string
          created_by: string | null
          currency: string | null
          delivery_date: string | null
          id: string
          items: Json | null
          notes: string | null
          order_date: string
          payment_terms: string | null
          po_number: string
          pr_id: string | null
          shipping_address: string | null
          status: string
          subtotal: number | null
          tax_amount: number | null
          title: string
          total_amount: number | null
          updated_at: string
          vendor: string
          vendor_contact: string | null
        }
        Insert: {
          approval_date?: string | null
          approved_by?: string | null
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          delivery_date?: string | null
          id?: string
          items?: Json | null
          notes?: string | null
          order_date?: string
          payment_terms?: string | null
          po_number: string
          pr_id?: string | null
          shipping_address?: string | null
          status?: string
          subtotal?: number | null
          tax_amount?: number | null
          title: string
          total_amount?: number | null
          updated_at?: string
          vendor: string
          vendor_contact?: string | null
        }
        Update: {
          approval_date?: string | null
          approved_by?: string | null
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          delivery_date?: string | null
          id?: string
          items?: Json | null
          notes?: string | null
          order_date?: string
          payment_terms?: string | null
          po_number?: string
          pr_id?: string | null
          shipping_address?: string | null
          status?: string
          subtotal?: number | null
          tax_amount?: number | null
          title?: string
          total_amount?: number | null
          updated_at?: string
          vendor?: string
          vendor_contact?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_pr_id_fkey"
            columns: ["pr_id"]
            isOneToOne: false
            referencedRelation: "purchase_requisitions"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_requisitions: {
        Row: {
          approval_date: string | null
          approved_by: string | null
          attachments: Json | null
          created_at: string
          created_by: string | null
          currency: string | null
          department: string | null
          description: string | null
          id: string
          items: Json | null
          justification: string | null
          notes: string | null
          pr_number: string
          priority: string | null
          rejection_reason: string | null
          requested_by: string
          requested_date: string
          required_date: string | null
          status: string
          title: string
          total_amount: number | null
          updated_at: string
        }
        Insert: {
          approval_date?: string | null
          approved_by?: string | null
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          department?: string | null
          description?: string | null
          id?: string
          items?: Json | null
          justification?: string | null
          notes?: string | null
          pr_number: string
          priority?: string | null
          rejection_reason?: string | null
          requested_by: string
          requested_date?: string
          required_date?: string | null
          status?: string
          title: string
          total_amount?: number | null
          updated_at?: string
        }
        Update: {
          approval_date?: string | null
          approved_by?: string | null
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          department?: string | null
          description?: string | null
          id?: string
          items?: Json | null
          justification?: string | null
          notes?: string | null
          pr_number?: string
          priority?: string | null
          rejection_reason?: string | null
          requested_by?: string
          requested_date?: string
          required_date?: string | null
          status?: string
          title?: string
          total_amount?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      return_requests: {
        Row: {
          condition: string
          created_at: string
          date: string
          department: string | null
          id: string
          item_id: string
          quantity: number
          reason: string | null
          returned_by: string
          status: string
          updated_at: string
          warehouse_id: string | null
        }
        Insert: {
          condition?: string
          created_at?: string
          date?: string
          department?: string | null
          id?: string
          item_id: string
          quantity: number
          reason?: string | null
          returned_by: string
          status?: string
          updated_at?: string
          warehouse_id?: string | null
        }
        Update: {
          condition?: string
          created_at?: string
          date?: string
          department?: string | null
          id?: string
          item_id?: string
          quantity?: number
          reason?: string | null
          returned_by?: string
          status?: string
          updated_at?: string
          warehouse_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "return_requests_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "return_requests_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      room_bookings: {
        Row: {
          attendees: number | null
          booking_date: string
          booking_number: string
          created_at: string
          created_by: string | null
          end_time: string
          hospitality_needs: string | null
          hospitality_status: string | null
          id: string
          is_recurring: boolean | null
          meeting_type: string | null
          notes: string | null
          organizer: string
          organizer_department: string | null
          organizer_email: string | null
          organizer_phone: string | null
          recurrence_pattern: string | null
          requirements: Json | null
          room_id: string | null
          setup_requirements: string | null
          start_time: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          attendees?: number | null
          booking_date?: string
          booking_number: string
          created_at?: string
          created_by?: string | null
          end_time: string
          hospitality_needs?: string | null
          hospitality_status?: string | null
          id?: string
          is_recurring?: boolean | null
          meeting_type?: string | null
          notes?: string | null
          organizer: string
          organizer_department?: string | null
          organizer_email?: string | null
          organizer_phone?: string | null
          recurrence_pattern?: string | null
          requirements?: Json | null
          room_id?: string | null
          setup_requirements?: string | null
          start_time: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          attendees?: number | null
          booking_date?: string
          booking_number?: string
          created_at?: string
          created_by?: string | null
          end_time?: string
          hospitality_needs?: string | null
          hospitality_status?: string | null
          id?: string
          is_recurring?: boolean | null
          meeting_type?: string | null
          notes?: string | null
          organizer?: string
          organizer_department?: string | null
          organizer_email?: string | null
          organizer_phone?: string | null
          recurrence_pattern?: string | null
          requirements?: Json | null
          room_id?: string | null
          setup_requirements?: string | null
          start_time?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_bookings_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "meeting_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      safety_inspections: {
        Row: {
          area: string | null
          attachments: string[] | null
          category: string | null
          checklist: Json | null
          corrective_actions: string | null
          created_at: string
          facility: string | null
          findings: Json | null
          follow_up_date: string | null
          id: string
          inspection_date: string | null
          inspection_number: string | null
          inspection_type: string | null
          inspector: string | null
          notes: string | null
          overall_score: number | null
          risk_level: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          area?: string | null
          attachments?: string[] | null
          category?: string | null
          checklist?: Json | null
          corrective_actions?: string | null
          created_at?: string
          facility?: string | null
          findings?: Json | null
          follow_up_date?: string | null
          id?: string
          inspection_date?: string | null
          inspection_number?: string | null
          inspection_type?: string | null
          inspector?: string | null
          notes?: string | null
          overall_score?: number | null
          risk_level?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          area?: string | null
          attachments?: string[] | null
          category?: string | null
          checklist?: Json | null
          corrective_actions?: string | null
          created_at?: string
          facility?: string | null
          findings?: Json | null
          follow_up_date?: string | null
          id?: string
          inspection_date?: string | null
          inspection_number?: string | null
          inspection_type?: string | null
          inspector?: string | null
          notes?: string | null
          overall_score?: number | null
          risk_level?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      satisfaction_surveys: {
        Row: {
          ai_sentiment: string | null
          average_rating: number | null
          category: string | null
          cleaning: number | null
          comment: string | null
          created_at: string
          created_by: string | null
          date: string | null
          department: string | null
          end_date: string | null
          facility: string | null
          hospitality: number | null
          id: string
          maintenance: number | null
          notes: string | null
          overall_experience: number | null
          priority: string | null
          questions: Json | null
          recommend: boolean | null
          respondent: string | null
          response: number | null
          results: Json | null
          security: number | null
          start_date: string | null
          status: string
          survey_number: string | null
          title: string | null
          total_responses: number | null
          updated_at: string
        }
        Insert: {
          ai_sentiment?: string | null
          average_rating?: number | null
          category?: string | null
          cleaning?: number | null
          comment?: string | null
          created_at?: string
          created_by?: string | null
          date?: string | null
          department?: string | null
          end_date?: string | null
          facility?: string | null
          hospitality?: number | null
          id?: string
          maintenance?: number | null
          notes?: string | null
          overall_experience?: number | null
          priority?: string | null
          questions?: Json | null
          recommend?: boolean | null
          respondent?: string | null
          response?: number | null
          results?: Json | null
          security?: number | null
          start_date?: string | null
          status?: string
          survey_number?: string | null
          title?: string | null
          total_responses?: number | null
          updated_at?: string
        }
        Update: {
          ai_sentiment?: string | null
          average_rating?: number | null
          category?: string | null
          cleaning?: number | null
          comment?: string | null
          created_at?: string
          created_by?: string | null
          date?: string | null
          department?: string | null
          end_date?: string | null
          facility?: string | null
          hospitality?: number | null
          id?: string
          maintenance?: number | null
          notes?: string | null
          overall_experience?: number | null
          priority?: string | null
          questions?: Json | null
          recommend?: boolean | null
          respondent?: string | null
          response?: number | null
          results?: Json | null
          security?: number | null
          start_date?: string | null
          status?: string
          survey_number?: string | null
          title?: string | null
          total_responses?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      security_rounds: {
        Row: {
          action_taken: string | null
          approvals: Json | null
          category: string | null
          checkpoints: Json | null
          civil_defense_notified: boolean | null
          closed_date: string | null
          created_at: string
          damage_estimate: string | null
          description: string | null
          end_time: string | null
          equipment_status: string | null
          evidence_description: string | null
          evidence_photos: string[] | null
          facility: string | null
          guard_name: string | null
          id: string
          immediate_action: string | null
          incidents_found: Json | null
          injuries_count: number | null
          involved_persons: string | null
          location: string | null
          notes: string | null
          observations: string | null
          police_notified: boolean | null
          police_report_number: string | null
          priority: string | null
          report_type: string | null
          reported_by: string | null
          reporter_department: string | null
          reporter_phone: string | null
          resolution: string | null
          round_date: string | null
          round_number: string | null
          round_time: string | null
          severity: string | null
          shift: string | null
          start_time: string | null
          status: string | null
          timeline: Json | null
          title: string | null
          updated_at: string
          weather_conditions: string | null
          witnesses_text: string | null
          zone: string | null
        }
        Insert: {
          action_taken?: string | null
          approvals?: Json | null
          category?: string | null
          checkpoints?: Json | null
          civil_defense_notified?: boolean | null
          closed_date?: string | null
          created_at?: string
          damage_estimate?: string | null
          description?: string | null
          end_time?: string | null
          equipment_status?: string | null
          evidence_description?: string | null
          evidence_photos?: string[] | null
          facility?: string | null
          guard_name?: string | null
          id?: string
          immediate_action?: string | null
          incidents_found?: Json | null
          injuries_count?: number | null
          involved_persons?: string | null
          location?: string | null
          notes?: string | null
          observations?: string | null
          police_notified?: boolean | null
          police_report_number?: string | null
          priority?: string | null
          report_type?: string | null
          reported_by?: string | null
          reporter_department?: string | null
          reporter_phone?: string | null
          resolution?: string | null
          round_date?: string | null
          round_number?: string | null
          round_time?: string | null
          severity?: string | null
          shift?: string | null
          start_time?: string | null
          status?: string | null
          timeline?: Json | null
          title?: string | null
          updated_at?: string
          weather_conditions?: string | null
          witnesses_text?: string | null
          zone?: string | null
        }
        Update: {
          action_taken?: string | null
          approvals?: Json | null
          category?: string | null
          checkpoints?: Json | null
          civil_defense_notified?: boolean | null
          closed_date?: string | null
          created_at?: string
          damage_estimate?: string | null
          description?: string | null
          end_time?: string | null
          equipment_status?: string | null
          evidence_description?: string | null
          evidence_photos?: string[] | null
          facility?: string | null
          guard_name?: string | null
          id?: string
          immediate_action?: string | null
          incidents_found?: Json | null
          injuries_count?: number | null
          involved_persons?: string | null
          location?: string | null
          notes?: string | null
          observations?: string | null
          police_notified?: boolean | null
          police_report_number?: string | null
          priority?: string | null
          report_type?: string | null
          reported_by?: string | null
          reporter_department?: string | null
          reporter_phone?: string | null
          resolution?: string | null
          round_date?: string | null
          round_number?: string | null
          round_time?: string | null
          severity?: string | null
          shift?: string | null
          start_time?: string | null
          status?: string | null
          timeline?: Json | null
          title?: string | null
          updated_at?: string
          weather_conditions?: string | null
          witnesses_text?: string | null
          zone?: string | null
        }
        Relationships: []
      }
      service_bills: {
        Row: {
          account_number: string | null
          accounting_account_name: string | null
          accounting_account_number: string | null
          alert_date: string | null
          amount: number
          attachments: Json | null
          bill_date: string
          bill_number: string
          billing_period_end: string | null
          billing_period_start: string | null
          consumption: number | null
          consumption_unit: string | null
          cost_center: string | null
          created_at: string
          created_by: string | null
          current_reading: number | null
          due_date: string | null
          facility: string
          id: string
          meter_number: string | null
          notes: string | null
          payment_date: string | null
          payment_method: string | null
          payment_reference: string | null
          previous_reading: number | null
          provider: string
          service_type: string
          status: string
          subscriber_name: string | null
          subscription_status: string | null
          total_amount: number
          updated_at: string
          vat_amount: number
        }
        Insert: {
          account_number?: string | null
          accounting_account_name?: string | null
          accounting_account_number?: string | null
          alert_date?: string | null
          amount?: number
          attachments?: Json | null
          bill_date?: string
          bill_number: string
          billing_period_end?: string | null
          billing_period_start?: string | null
          consumption?: number | null
          consumption_unit?: string | null
          cost_center?: string | null
          created_at?: string
          created_by?: string | null
          current_reading?: number | null
          due_date?: string | null
          facility?: string
          id?: string
          meter_number?: string | null
          notes?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          previous_reading?: number | null
          provider?: string
          service_type?: string
          status?: string
          subscriber_name?: string | null
          subscription_status?: string | null
          total_amount?: number
          updated_at?: string
          vat_amount?: number
        }
        Update: {
          account_number?: string | null
          accounting_account_name?: string | null
          accounting_account_number?: string | null
          alert_date?: string | null
          amount?: number
          attachments?: Json | null
          bill_date?: string
          bill_number?: string
          billing_period_end?: string | null
          billing_period_start?: string | null
          consumption?: number | null
          consumption_unit?: string | null
          cost_center?: string | null
          created_at?: string
          created_by?: string | null
          current_reading?: number | null
          due_date?: string | null
          facility?: string
          id?: string
          meter_number?: string | null
          notes?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          previous_reading?: number | null
          provider?: string
          service_type?: string
          status?: string
          subscriber_name?: string | null
          subscription_status?: string | null
          total_amount?: number
          updated_at?: string
          vat_amount?: number
        }
        Relationships: []
      }
      service_payment_requests: {
        Row: {
          amount: number
          approval_date: string | null
          approved_by: string | null
          bill_id: string
          created_at: string
          department: string | null
          id: string
          notes: string | null
          priority: string | null
          rejection_reason: string | null
          request_number: string
          requested_by: string
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          approval_date?: string | null
          approved_by?: string | null
          bill_id: string
          created_at?: string
          department?: string | null
          id?: string
          notes?: string | null
          priority?: string | null
          rejection_reason?: string | null
          request_number: string
          requested_by?: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          approval_date?: string | null
          approved_by?: string | null
          bill_id?: string
          created_at?: string
          department?: string | null
          id?: string
          notes?: string | null
          priority?: string | null
          rejection_reason?: string | null
          request_number?: string
          requested_by?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_payment_requests_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "service_bills"
            referencedColumns: ["id"]
          },
        ]
      }
      service_requests: {
        Row: {
          approval_date: string | null
          approved_by: string | null
          assigned_to: string | null
          attachments: Json | null
          category: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          delivery_location: string | null
          department: string | null
          description: string | null
          estimated_cost: number | null
          id: string
          items: Json | null
          needed_date: string | null
          notes: string | null
          priority: string | null
          quantity: number | null
          request_number: string
          request_type: string
          requested_by: string
          requester_phone: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          approval_date?: string | null
          approved_by?: string | null
          assigned_to?: string | null
          attachments?: Json | null
          category?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          delivery_location?: string | null
          department?: string | null
          description?: string | null
          estimated_cost?: number | null
          id?: string
          items?: Json | null
          needed_date?: string | null
          notes?: string | null
          priority?: string | null
          quantity?: number | null
          request_number: string
          request_type?: string
          requested_by: string
          requester_phone?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          approval_date?: string | null
          approved_by?: string | null
          assigned_to?: string | null
          attachments?: Json | null
          category?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          delivery_location?: string | null
          department?: string | null
          description?: string | null
          estimated_cost?: number | null
          id?: string
          items?: Json | null
          needed_date?: string | null
          notes?: string | null
          priority?: string | null
          quantity?: number | null
          request_number?: string
          request_type?: string
          requested_by?: string
          requester_phone?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      setting_branches: {
        Row: {
          address: string | null
          asset_count: number | null
          city: string
          code: string
          created_at: string
          email: string | null
          employee_count: number | null
          fax: string | null
          id: string
          latitude: string | null
          longitude: string | null
          manager: string | null
          name: string
          notes: string | null
          opening_date: string | null
          phone: string | null
          postal_code: string | null
          status: string
          type: string
          updated_at: string
          working_hours: string | null
        }
        Insert: {
          address?: string | null
          asset_count?: number | null
          city: string
          code: string
          created_at?: string
          email?: string | null
          employee_count?: number | null
          fax?: string | null
          id?: string
          latitude?: string | null
          longitude?: string | null
          manager?: string | null
          name: string
          notes?: string | null
          opening_date?: string | null
          phone?: string | null
          postal_code?: string | null
          status?: string
          type?: string
          updated_at?: string
          working_hours?: string | null
        }
        Update: {
          address?: string | null
          asset_count?: number | null
          city?: string
          code?: string
          created_at?: string
          email?: string | null
          employee_count?: number | null
          fax?: string | null
          id?: string
          latitude?: string | null
          longitude?: string | null
          manager?: string | null
          name?: string
          notes?: string | null
          opening_date?: string | null
          phone?: string | null
          postal_code?: string | null
          status?: string
          type?: string
          updated_at?: string
          working_hours?: string | null
        }
        Relationships: []
      }
      setting_locations: {
        Row: {
          asset_count: number | null
          branch: string | null
          capacity: number | null
          code: string
          created_at: string
          floor: string | null
          id: string
          name: string
          responsible_person: string | null
          room: string | null
          status: string
          type: string
          updated_at: string
        }
        Insert: {
          asset_count?: number | null
          branch?: string | null
          capacity?: number | null
          code: string
          created_at?: string
          floor?: string | null
          id?: string
          name: string
          responsible_person?: string | null
          room?: string | null
          status?: string
          type?: string
          updated_at?: string
        }
        Update: {
          asset_count?: number | null
          branch?: string | null
          capacity?: number | null
          code?: string
          created_at?: string
          floor?: string | null
          id?: string
          name?: string
          responsible_person?: string | null
          room?: string | null
          status?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      setting_vendor_evaluations: {
        Row: {
          communication_score: number | null
          created_at: string
          date: string
          delivery_score: number | null
          evaluator: string | null
          id: string
          notes: string | null
          overall_score: number | null
          price_score: number | null
          quality_score: number | null
          vendor_id: string
        }
        Insert: {
          communication_score?: number | null
          created_at?: string
          date: string
          delivery_score?: number | null
          evaluator?: string | null
          id?: string
          notes?: string | null
          overall_score?: number | null
          price_score?: number | null
          quality_score?: number | null
          vendor_id: string
        }
        Update: {
          communication_score?: number | null
          created_at?: string
          date?: string
          delivery_score?: number | null
          evaluator?: string | null
          id?: string
          notes?: string | null
          overall_score?: number | null
          price_score?: number | null
          quality_score?: number | null
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "setting_vendor_evaluations_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "setting_vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      setting_vendors: {
        Row: {
          address: string | null
          bank_name: string | null
          city: string | null
          contact_person: string | null
          contact_phone: string | null
          contract_end: string | null
          contract_start: string | null
          cr_number: string | null
          created_at: string
          email: string | null
          iban: string | null
          id: string
          name: string
          notes: string | null
          payment_terms: string | null
          phone: string | null
          qualification_status: string | null
          rating: number | null
          specialization: string | null
          status: string
          tax_number: string | null
          total_amount: number | null
          total_orders: number | null
          type: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          bank_name?: string | null
          city?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          contract_end?: string | null
          contract_start?: string | null
          cr_number?: string | null
          created_at?: string
          email?: string | null
          iban?: string | null
          id?: string
          name: string
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          qualification_status?: string | null
          rating?: number | null
          specialization?: string | null
          status?: string
          tax_number?: string | null
          total_amount?: number | null
          total_orders?: number | null
          type?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          bank_name?: string | null
          city?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          contract_end?: string | null
          contract_start?: string | null
          cr_number?: string | null
          created_at?: string
          email?: string | null
          iban?: string | null
          id?: string
          name?: string
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          qualification_status?: string | null
          rating?: number | null
          specialization?: string | null
          status?: string
          tax_number?: string | null
          total_amount?: number | null
          total_orders?: number | null
          type?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      spare_parts_invoices: {
        Row: {
          approved_by: string | null
          attachments: Json | null
          created_at: string
          created_by: string | null
          grand_total: number
          id: string
          invoice_date: string
          invoice_number: string
          notes: string | null
          parts: Json
          payment_date: string | null
          payment_method: string | null
          payment_status: string
          plate_number: string | null
          subtotal: number
          updated_at: string
          vat_amount: number
          vehicle_name: string
          vendor: string
          work_order_id: string | null
        }
        Insert: {
          approved_by?: string | null
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          grand_total?: number
          id?: string
          invoice_date?: string
          invoice_number: string
          notes?: string | null
          parts?: Json
          payment_date?: string | null
          payment_method?: string | null
          payment_status?: string
          plate_number?: string | null
          subtotal?: number
          updated_at?: string
          vat_amount?: number
          vehicle_name: string
          vendor: string
          work_order_id?: string | null
        }
        Update: {
          approved_by?: string | null
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          grand_total?: number
          id?: string
          invoice_date?: string
          invoice_number?: string
          notes?: string | null
          parts?: Json
          payment_date?: string | null
          payment_method?: string | null
          payment_status?: string
          plate_number?: string | null
          subtotal?: number
          updated_at?: string
          vat_amount?: number
          vehicle_name?: string
          vendor?: string
          work_order_id?: string | null
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          approved_by: string | null
          balance_after: number | null
          balance_before: number | null
          created_at: string
          date: string
          department: string | null
          from_warehouse_id: string | null
          id: string
          item_id: string
          notes: string | null
          performed_by: string | null
          quantity: number
          reference: string | null
          to_warehouse_id: string | null
          type: string
        }
        Insert: {
          approved_by?: string | null
          balance_after?: number | null
          balance_before?: number | null
          created_at?: string
          date?: string
          department?: string | null
          from_warehouse_id?: string | null
          id?: string
          item_id: string
          notes?: string | null
          performed_by?: string | null
          quantity: number
          reference?: string | null
          to_warehouse_id?: string | null
          type?: string
        }
        Update: {
          approved_by?: string | null
          balance_after?: number | null
          balance_before?: number | null
          created_at?: string
          date?: string
          department?: string | null
          from_warehouse_id?: string | null
          id?: string
          item_id?: string
          notes?: string | null
          performed_by?: string | null
          quantity?: number
          reference?: string | null
          to_warehouse_id?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_from_warehouse_id_fkey"
            columns: ["from_warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_to_warehouse_id_fkey"
            columns: ["to_warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      stocktaking_items: {
        Row: {
          actual_qty: number
          adjusted: boolean | null
          created_at: string
          difference: number | null
          id: string
          item_id: string
          notes: string | null
          root_cause: string | null
          stocktaking_id: string
          system_qty: number
        }
        Insert: {
          actual_qty?: number
          adjusted?: boolean | null
          created_at?: string
          difference?: number | null
          id?: string
          item_id: string
          notes?: string | null
          root_cause?: string | null
          stocktaking_id: string
          system_qty?: number
        }
        Update: {
          actual_qty?: number
          adjusted?: boolean | null
          created_at?: string
          difference?: number | null
          id?: string
          item_id?: string
          notes?: string | null
          root_cause?: string | null
          stocktaking_id?: string
          system_qty?: number
        }
        Relationships: [
          {
            foreignKeyName: "stocktaking_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stocktaking_items_stocktaking_id_fkey"
            columns: ["stocktaking_id"]
            isOneToOne: false
            referencedRelation: "stocktakings"
            referencedColumns: ["id"]
          },
        ]
      }
      stocktakings: {
        Row: {
          adjustment_value: number | null
          completed_date: string | null
          created_at: string
          discrepancies: number | null
          id: string
          items_count: number | null
          scheduled_date: string
          status: string
          supervisor: string | null
          team: string[] | null
          title: string
          type: string
          updated_at: string
          warehouse_id: string | null
        }
        Insert: {
          adjustment_value?: number | null
          completed_date?: string | null
          created_at?: string
          discrepancies?: number | null
          id?: string
          items_count?: number | null
          scheduled_date: string
          status?: string
          supervisor?: string | null
          team?: string[] | null
          title: string
          type?: string
          updated_at?: string
          warehouse_id?: string | null
        }
        Update: {
          adjustment_value?: number | null
          completed_date?: string | null
          created_at?: string
          discrepancies?: number | null
          id?: string
          items_count?: number | null
          scheduled_date?: string
          status?: string
          supervisor?: string | null
          team?: string[] | null
          title?: string
          type?: string
          updated_at?: string
          warehouse_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stocktakings_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_progress: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          notes: string | null
          skip_reason: string | null
          skipped: boolean | null
          status: string
          step_id: string
          step_label: string
          step_order: number
          tour_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          skip_reason?: string | null
          skipped?: boolean | null
          status?: string
          step_id: string
          step_label: string
          step_order?: number
          tour_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          skip_reason?: string | null
          skipped?: boolean | null
          status?: string
          step_id?: string
          step_label?: string
          step_order?: number
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_progress_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tours: {
        Row: {
          confirmation_sent: boolean | null
          created_at: string
          created_by: string | null
          duration_minutes: number | null
          enable_reminder: boolean | null
          escort_employee: string | null
          id: string
          notes: string | null
          qr_code: string | null
          reminder_sent: boolean | null
          responsible_department: string | null
          sections_to_visit: Json | null
          start_time: string | null
          status: string
          tour_date: string
          tour_number: string
          updated_at: string
          visit_id: string
        }
        Insert: {
          confirmation_sent?: boolean | null
          created_at?: string
          created_by?: string | null
          duration_minutes?: number | null
          enable_reminder?: boolean | null
          escort_employee?: string | null
          id?: string
          notes?: string | null
          qr_code?: string | null
          reminder_sent?: boolean | null
          responsible_department?: string | null
          sections_to_visit?: Json | null
          start_time?: string | null
          status?: string
          tour_date?: string
          tour_number: string
          updated_at?: string
          visit_id: string
        }
        Update: {
          confirmation_sent?: boolean | null
          created_at?: string
          created_by?: string | null
          duration_minutes?: number | null
          enable_reminder?: boolean | null
          escort_employee?: string | null
          id?: string
          notes?: string | null
          qr_code?: string | null
          reminder_sent?: boolean | null
          responsible_department?: string | null
          sections_to_visit?: Json | null
          start_time?: string | null
          status?: string
          tour_date?: string
          tour_number?: string
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tours_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      traffic_violations: {
        Row: {
          amount: number
          city: string | null
          created_at: string
          driver_id: string | null
          driver_name: string | null
          due_date: string | null
          id: string
          location: string | null
          movement_id: string | null
          notes: string | null
          paid_by: string | null
          payment_date: string | null
          payment_status: string
          plate_number: string | null
          responsible_party: string | null
          status: string | null
          updated_at: string
          vehicle_id: string | null
          vehicle_name: string
          violation_date: string
          violation_number: string
          violation_source: string | null
          violation_type: string
        }
        Insert: {
          amount?: number
          city?: string | null
          created_at?: string
          driver_id?: string | null
          driver_name?: string | null
          due_date?: string | null
          id?: string
          location?: string | null
          movement_id?: string | null
          notes?: string | null
          paid_by?: string | null
          payment_date?: string | null
          payment_status?: string
          plate_number?: string | null
          responsible_party?: string | null
          status?: string | null
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name: string
          violation_date?: string
          violation_number: string
          violation_source?: string | null
          violation_type?: string
        }
        Update: {
          amount?: number
          city?: string | null
          created_at?: string
          driver_id?: string | null
          driver_name?: string | null
          due_date?: string | null
          id?: string
          location?: string | null
          movement_id?: string | null
          notes?: string | null
          paid_by?: string | null
          payment_date?: string | null
          payment_status?: string
          plate_number?: string | null
          responsible_party?: string | null
          status?: string | null
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name?: string
          violation_date?: string
          violation_number?: string
          violation_source?: string | null
          violation_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "traffic_violations_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "traffic_violations_movement_id_fkey"
            columns: ["movement_id"]
            isOneToOne: false
            referencedRelation: "vehicle_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "traffic_violations_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      transport_requests: {
        Row: {
          actual_return_date: string | null
          approval_notes: string | null
          approved_at: string | null
          approved_by: string | null
          assigned_driver: string | null
          assigned_vehicle: string | null
          attachments: Json | null
          closed_at: string | null
          closed_by: string | null
          closure_notes: string | null
          created_at: string
          created_by: string | null
          destination: string | null
          feedback: string | null
          id: string
          mileage_end: number | null
          mileage_start: number | null
          notes: string | null
          passengers_count: number | null
          passengers_names: Json | null
          pickup_location: string | null
          priority: string | null
          purpose: string | null
          rating: number | null
          request_date: string
          request_number: string
          requester_department: string | null
          requester_name: string
          requester_phone: string | null
          return_date: string | null
          return_time: string | null
          reviewed_at: string | null
          reviewer_name: string | null
          reviewer_notes: string | null
          scheduled_at: string | null
          scheduled_by: string | null
          status: string
          title: string
          trip_date: string
          trip_ended_at: string | null
          trip_started_at: string | null
          trip_time: string | null
          updated_at: string
          vehicle_type: string | null
          workflow_stage: string
        }
        Insert: {
          actual_return_date?: string | null
          approval_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          assigned_driver?: string | null
          assigned_vehicle?: string | null
          attachments?: Json | null
          closed_at?: string | null
          closed_by?: string | null
          closure_notes?: string | null
          created_at?: string
          created_by?: string | null
          destination?: string | null
          feedback?: string | null
          id?: string
          mileage_end?: number | null
          mileage_start?: number | null
          notes?: string | null
          passengers_count?: number | null
          passengers_names?: Json | null
          pickup_location?: string | null
          priority?: string | null
          purpose?: string | null
          rating?: number | null
          request_date?: string
          request_number: string
          requester_department?: string | null
          requester_name: string
          requester_phone?: string | null
          return_date?: string | null
          return_time?: string | null
          reviewed_at?: string | null
          reviewer_name?: string | null
          reviewer_notes?: string | null
          scheduled_at?: string | null
          scheduled_by?: string | null
          status?: string
          title: string
          trip_date: string
          trip_ended_at?: string | null
          trip_started_at?: string | null
          trip_time?: string | null
          updated_at?: string
          vehicle_type?: string | null
          workflow_stage?: string
        }
        Update: {
          actual_return_date?: string | null
          approval_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          assigned_driver?: string | null
          assigned_vehicle?: string | null
          attachments?: Json | null
          closed_at?: string | null
          closed_by?: string | null
          closure_notes?: string | null
          created_at?: string
          created_by?: string | null
          destination?: string | null
          feedback?: string | null
          id?: string
          mileage_end?: number | null
          mileage_start?: number | null
          notes?: string | null
          passengers_count?: number | null
          passengers_names?: Json | null
          pickup_location?: string | null
          priority?: string | null
          purpose?: string | null
          rating?: number | null
          request_date?: string
          request_number?: string
          requester_department?: string | null
          requester_name?: string
          requester_phone?: string | null
          return_date?: string | null
          return_time?: string | null
          reviewed_at?: string | null
          reviewer_name?: string | null
          reviewer_notes?: string | null
          scheduled_at?: string | null
          scheduled_by?: string | null
          status?: string
          title?: string
          trip_date?: string
          trip_ended_at?: string | null
          trip_started_at?: string | null
          trip_time?: string | null
          updated_at?: string
          vehicle_type?: string | null
          workflow_stage?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vehicle_accidents: {
        Row: {
          accident_date: string
          accident_number: string
          accident_time: string | null
          attachments: Json | null
          cause_category: string | null
          city: string | null
          claim_date: string | null
          claim_number: string | null
          claim_status: string | null
          compensation_amount: number | null
          created_at: string
          created_by: string | null
          damages: string | null
          description: string
          driver_id: string | null
          driver_name: string | null
          has_traffic_report: boolean | null
          id: string
          insurance_company: string | null
          insurance_notes: string | null
          linked_maintenance_report_id: string | null
          linked_work_order_id: string | null
          location: string | null
          notes: string | null
          other_parties: string | null
          photos: string[] | null
          plate_number: string | null
          repair_cost: number | null
          repair_end_date: string | null
          repair_start_date: string | null
          repair_status: string | null
          repair_workshop: string | null
          reported_by: string | null
          responsible_party: string | null
          severity: string
          status: string
          traffic_report_number: string | null
          updated_at: string
          vehicle_id: string | null
          vehicle_name: string
        }
        Insert: {
          accident_date?: string
          accident_number: string
          accident_time?: string | null
          attachments?: Json | null
          cause_category?: string | null
          city?: string | null
          claim_date?: string | null
          claim_number?: string | null
          claim_status?: string | null
          compensation_amount?: number | null
          created_at?: string
          created_by?: string | null
          damages?: string | null
          description: string
          driver_id?: string | null
          driver_name?: string | null
          has_traffic_report?: boolean | null
          id?: string
          insurance_company?: string | null
          insurance_notes?: string | null
          linked_maintenance_report_id?: string | null
          linked_work_order_id?: string | null
          location?: string | null
          notes?: string | null
          other_parties?: string | null
          photos?: string[] | null
          plate_number?: string | null
          repair_cost?: number | null
          repair_end_date?: string | null
          repair_start_date?: string | null
          repair_status?: string | null
          repair_workshop?: string | null
          reported_by?: string | null
          responsible_party?: string | null
          severity?: string
          status?: string
          traffic_report_number?: string | null
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name: string
        }
        Update: {
          accident_date?: string
          accident_number?: string
          accident_time?: string | null
          attachments?: Json | null
          cause_category?: string | null
          city?: string | null
          claim_date?: string | null
          claim_number?: string | null
          claim_status?: string | null
          compensation_amount?: number | null
          created_at?: string
          created_by?: string | null
          damages?: string | null
          description?: string
          driver_id?: string | null
          driver_name?: string | null
          has_traffic_report?: boolean | null
          id?: string
          insurance_company?: string | null
          insurance_notes?: string | null
          linked_maintenance_report_id?: string | null
          linked_work_order_id?: string | null
          location?: string | null
          notes?: string | null
          other_parties?: string | null
          photos?: string[] | null
          plate_number?: string | null
          repair_cost?: number | null
          repair_end_date?: string | null
          repair_start_date?: string | null
          repair_status?: string | null
          repair_workshop?: string | null
          reported_by?: string | null
          responsible_party?: string | null
          severity?: string
          status?: string
          traffic_report_number?: string | null
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_accidents_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_accidents_linked_maintenance_report_id_fkey"
            columns: ["linked_maintenance_report_id"]
            isOneToOne: false
            referencedRelation: "vehicle_maintenance_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_accidents_linked_work_order_id_fkey"
            columns: ["linked_work_order_id"]
            isOneToOne: false
            referencedRelation: "vehicle_work_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_accidents_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_inspections: {
        Row: {
          attachments: Json | null
          created_at: string
          estimated_cost: number | null
          fault_description: string | null
          fault_type: string | null
          id: string
          inspection_date: string
          inspection_number: string
          inspector: string
          notes: string | null
          plate_number: string | null
          recommendation: string | null
          report_id: string | null
          required_parts: string | null
          status: string
          updated_at: string
          vehicle_id: string | null
          vehicle_name: string
        }
        Insert: {
          attachments?: Json | null
          created_at?: string
          estimated_cost?: number | null
          fault_description?: string | null
          fault_type?: string | null
          id?: string
          inspection_date?: string
          inspection_number: string
          inspector: string
          notes?: string | null
          plate_number?: string | null
          recommendation?: string | null
          report_id?: string | null
          required_parts?: string | null
          status?: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name: string
        }
        Update: {
          attachments?: Json | null
          created_at?: string
          estimated_cost?: number | null
          fault_description?: string | null
          fault_type?: string | null
          id?: string
          inspection_date?: string
          inspection_number?: string
          inspector?: string
          notes?: string | null
          plate_number?: string | null
          recommendation?: string | null
          report_id?: string | null
          required_parts?: string | null
          status?: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_inspections_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "vehicle_maintenance_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_inspections_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_insurance: {
        Row: {
          contact_info: string | null
          cost: number
          coverage_details: string | null
          created_at: string
          end_date: string
          id: string
          insurance_company: string
          insurance_type: string
          notes: string | null
          plate_number: string | null
          policy_number: string
          start_date: string
          status: string
          updated_at: string
          vehicle_id: string | null
          vehicle_name: string
        }
        Insert: {
          contact_info?: string | null
          cost?: number
          coverage_details?: string | null
          created_at?: string
          end_date: string
          id?: string
          insurance_company: string
          insurance_type?: string
          notes?: string | null
          plate_number?: string | null
          policy_number: string
          start_date: string
          status?: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name: string
        }
        Update: {
          contact_info?: string | null
          cost?: number
          coverage_details?: string | null
          created_at?: string
          end_date?: string
          id?: string
          insurance_company?: string
          insurance_type?: string
          notes?: string | null
          plate_number?: string | null
          policy_number?: string
          start_date?: string
          status?: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_insurance_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_licenses: {
        Row: {
          created_at: string
          end_date: string
          fees: number | null
          id: string
          inspection_center: string | null
          inspection_date: string | null
          inspection_end_date: string | null
          inspection_status: string | null
          issue_date: string
          license_number: string
          license_type: string | null
          notes: string | null
          plate_number: string | null
          status: string
          updated_at: string
          vehicle_id: string | null
          vehicle_name: string
        }
        Insert: {
          created_at?: string
          end_date: string
          fees?: number | null
          id?: string
          inspection_center?: string | null
          inspection_date?: string | null
          inspection_end_date?: string | null
          inspection_status?: string | null
          issue_date: string
          license_number: string
          license_type?: string | null
          notes?: string | null
          plate_number?: string | null
          status?: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name: string
        }
        Update: {
          created_at?: string
          end_date?: string
          fees?: number | null
          id?: string
          inspection_center?: string | null
          inspection_date?: string | null
          inspection_end_date?: string | null
          inspection_status?: string | null
          issue_date?: string
          license_number?: string
          license_type?: string | null
          notes?: string | null
          plate_number?: string | null
          status?: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_licenses_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_maintenance_history: {
        Row: {
          cost: number | null
          created_at: string
          description: string | null
          id: string
          maintenance_date: string
          maintenance_type: string
          next_maintenance_date: string | null
          next_maintenance_km: number | null
          notes: string | null
          odometer_reading: number | null
          parts_replaced: string | null
          plate_number: string | null
          vehicle_id: string | null
          vehicle_name: string
          work_order_id: string | null
          workshop: string | null
        }
        Insert: {
          cost?: number | null
          created_at?: string
          description?: string | null
          id?: string
          maintenance_date?: string
          maintenance_type: string
          next_maintenance_date?: string | null
          next_maintenance_km?: number | null
          notes?: string | null
          odometer_reading?: number | null
          parts_replaced?: string | null
          plate_number?: string | null
          vehicle_id?: string | null
          vehicle_name: string
          work_order_id?: string | null
          workshop?: string | null
        }
        Update: {
          cost?: number | null
          created_at?: string
          description?: string | null
          id?: string
          maintenance_date?: string
          maintenance_type?: string
          next_maintenance_date?: string | null
          next_maintenance_km?: number | null
          notes?: string | null
          odometer_reading?: number | null
          parts_replaced?: string | null
          plate_number?: string | null
          vehicle_id?: string | null
          vehicle_name?: string
          work_order_id?: string | null
          workshop?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_maintenance_history_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_maintenance_history_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "vehicle_work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_maintenance_reports: {
        Row: {
          attachments: Json | null
          created_at: string
          created_by: string | null
          driver: string | null
          id: string
          issue_description: string
          issue_type: string
          notes: string | null
          plate_number: string | null
          priority: string
          report_date: string
          report_number: string
          source: string | null
          status: string
          updated_at: string
          vehicle_id: string | null
          vehicle_name: string
        }
        Insert: {
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          driver?: string | null
          id?: string
          issue_description: string
          issue_type?: string
          notes?: string | null
          plate_number?: string | null
          priority?: string
          report_date?: string
          report_number: string
          source?: string | null
          status?: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name: string
        }
        Update: {
          attachments?: Json | null
          created_at?: string
          created_by?: string | null
          driver?: string | null
          id?: string
          issue_description?: string
          issue_type?: string
          notes?: string | null
          plate_number?: string | null
          priority?: string
          report_date?: string
          report_number?: string
          source?: string | null
          status?: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name?: string
        }
        Relationships: []
      }
      vehicle_movements: {
        Row: {
          actual_arrival: string | null
          alerts: Json | null
          attachments: Json | null
          checkpoints: Json | null
          created_at: string
          created_by: string | null
          departure_date: string
          departure_time: string | null
          destination: string
          distance_km: number | null
          driver: string
          driver_id: string | null
          driver_phone: string | null
          duration_minutes: number | null
          estimated_arrival: string | null
          fuel_level_end: string | null
          fuel_level_start: string | null
          gps_tracking: Json | null
          id: string
          last_gps_update: string | null
          last_known_lat: number | null
          last_known_lng: number | null
          mileage_end: number | null
          mileage_start: number | null
          movement_number: string
          notes: string | null
          passengers_count: number | null
          passengers_names: Json | null
          pickup_location: string | null
          plate_number: string | null
          purpose: string | null
          return_date: string | null
          return_time: string | null
          route_description: string | null
          speed: number | null
          status: string
          transport_request_id: string | null
          updated_at: string
          vehicle: string
          vehicle_id: string | null
        }
        Insert: {
          actual_arrival?: string | null
          alerts?: Json | null
          attachments?: Json | null
          checkpoints?: Json | null
          created_at?: string
          created_by?: string | null
          departure_date?: string
          departure_time?: string | null
          destination: string
          distance_km?: number | null
          driver: string
          driver_id?: string | null
          driver_phone?: string | null
          duration_minutes?: number | null
          estimated_arrival?: string | null
          fuel_level_end?: string | null
          fuel_level_start?: string | null
          gps_tracking?: Json | null
          id?: string
          last_gps_update?: string | null
          last_known_lat?: number | null
          last_known_lng?: number | null
          mileage_end?: number | null
          mileage_start?: number | null
          movement_number: string
          notes?: string | null
          passengers_count?: number | null
          passengers_names?: Json | null
          pickup_location?: string | null
          plate_number?: string | null
          purpose?: string | null
          return_date?: string | null
          return_time?: string | null
          route_description?: string | null
          speed?: number | null
          status?: string
          transport_request_id?: string | null
          updated_at?: string
          vehicle: string
          vehicle_id?: string | null
        }
        Update: {
          actual_arrival?: string | null
          alerts?: Json | null
          attachments?: Json | null
          checkpoints?: Json | null
          created_at?: string
          created_by?: string | null
          departure_date?: string
          departure_time?: string | null
          destination?: string
          distance_km?: number | null
          driver?: string
          driver_id?: string | null
          driver_phone?: string | null
          duration_minutes?: number | null
          estimated_arrival?: string | null
          fuel_level_end?: string | null
          fuel_level_start?: string | null
          gps_tracking?: Json | null
          id?: string
          last_gps_update?: string | null
          last_known_lat?: number | null
          last_known_lng?: number | null
          mileage_end?: number | null
          mileage_start?: number | null
          movement_number?: string
          notes?: string | null
          passengers_count?: number | null
          passengers_names?: Json | null
          pickup_location?: string | null
          plate_number?: string | null
          purpose?: string | null
          return_date?: string | null
          return_time?: string | null
          route_description?: string | null
          speed?: number | null
          status?: string
          transport_request_id?: string | null
          updated_at?: string
          vehicle?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_movements_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_movements_transport_request_id_fkey"
            columns: ["transport_request_id"]
            isOneToOne: false
            referencedRelation: "transport_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_movements_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_renewal_log: {
        Row: {
          cost: number | null
          created_at: string
          id: string
          new_end_date: string
          notes: string | null
          old_end_date: string | null
          plate_number: string | null
          reference_id: string | null
          renewal_date: string
          renewal_type: string
          renewed_by: string | null
          vehicle_name: string
        }
        Insert: {
          cost?: number | null
          created_at?: string
          id?: string
          new_end_date: string
          notes?: string | null
          old_end_date?: string | null
          plate_number?: string | null
          reference_id?: string | null
          renewal_date?: string
          renewal_type?: string
          renewed_by?: string | null
          vehicle_name: string
        }
        Update: {
          cost?: number | null
          created_at?: string
          id?: string
          new_end_date?: string
          notes?: string | null
          old_end_date?: string | null
          plate_number?: string | null
          reference_id?: string | null
          renewal_date?: string
          renewal_type?: string
          renewed_by?: string | null
          vehicle_name?: string
        }
        Relationships: []
      }
      vehicle_work_orders: {
        Row: {
          accident_id: string | null
          actual_cost: number | null
          actual_end_date: string | null
          approval_date: string | null
          approved_by: string | null
          assigned_technician: string | null
          attachments: Json | null
          closure_notes: string | null
          closure_result: string | null
          created_at: string
          created_by: string | null
          estimated_cost: number | null
          expected_end_date: string | null
          id: string
          inspection_id: string | null
          maintenance_type: string
          notes: string | null
          parts_used: Json | null
          plate_number: string | null
          progress: number | null
          report_id: string | null
          start_date: string | null
          status: string
          updated_at: string
          vehicle_id: string | null
          vehicle_name: string
          work_order_number: string
          work_performed: string | null
          workshop: string | null
          workshop_type: string | null
        }
        Insert: {
          accident_id?: string | null
          actual_cost?: number | null
          actual_end_date?: string | null
          approval_date?: string | null
          approved_by?: string | null
          assigned_technician?: string | null
          attachments?: Json | null
          closure_notes?: string | null
          closure_result?: string | null
          created_at?: string
          created_by?: string | null
          estimated_cost?: number | null
          expected_end_date?: string | null
          id?: string
          inspection_id?: string | null
          maintenance_type?: string
          notes?: string | null
          parts_used?: Json | null
          plate_number?: string | null
          progress?: number | null
          report_id?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name: string
          work_order_number: string
          work_performed?: string | null
          workshop?: string | null
          workshop_type?: string | null
        }
        Update: {
          accident_id?: string | null
          actual_cost?: number | null
          actual_end_date?: string | null
          approval_date?: string | null
          approved_by?: string | null
          assigned_technician?: string | null
          attachments?: Json | null
          closure_notes?: string | null
          closure_result?: string | null
          created_at?: string
          created_by?: string | null
          estimated_cost?: number | null
          expected_end_date?: string | null
          id?: string
          inspection_id?: string | null
          maintenance_type?: string
          notes?: string | null
          parts_used?: Json | null
          plate_number?: string | null
          progress?: number | null
          report_id?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_name?: string
          work_order_number?: string
          work_performed?: string | null
          workshop?: string | null
          workshop_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_work_orders_accident_id_fkey"
            columns: ["accident_id"]
            isOneToOne: false
            referencedRelation: "vehicle_accidents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_work_orders_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "vehicle_inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_work_orders_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "vehicle_maintenance_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_work_orders_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicles: {
        Row: {
          assigned_driver: string | null
          brand: string
          classification: string | null
          color: string | null
          created_at: string
          department: string | null
          driver_id: string | null
          driver_phone: string | null
          fuel_type: string | null
          id: string
          insurance_company: string | null
          insurance_expiry: string | null
          insurance_type: string | null
          is_active: boolean | null
          location: string | null
          mileage: number | null
          model: string
          notes: string | null
          plate_number: string
          purchase_cost: number | null
          purchase_date: string | null
          registration_expiry: string | null
          status: string
          type: string | null
          updated_at: string
          vin: string | null
          year: number
        }
        Insert: {
          assigned_driver?: string | null
          brand: string
          classification?: string | null
          color?: string | null
          created_at?: string
          department?: string | null
          driver_id?: string | null
          driver_phone?: string | null
          fuel_type?: string | null
          id?: string
          insurance_company?: string | null
          insurance_expiry?: string | null
          insurance_type?: string | null
          is_active?: boolean | null
          location?: string | null
          mileage?: number | null
          model: string
          notes?: string | null
          plate_number: string
          purchase_cost?: number | null
          purchase_date?: string | null
          registration_expiry?: string | null
          status?: string
          type?: string | null
          updated_at?: string
          vin?: string | null
          year?: number
        }
        Update: {
          assigned_driver?: string | null
          brand?: string
          classification?: string | null
          color?: string | null
          created_at?: string
          department?: string | null
          driver_id?: string | null
          driver_phone?: string | null
          fuel_type?: string | null
          id?: string
          insurance_company?: string | null
          insurance_expiry?: string | null
          insurance_type?: string | null
          is_active?: boolean | null
          location?: string | null
          mileage?: number | null
          model?: string
          notes?: string | null
          plate_number?: string
          purchase_cost?: number | null
          purchase_date?: string | null
          registration_expiry?: string | null
          status?: string
          type?: string | null
          updated_at?: string
          vin?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_contracts: {
        Row: {
          auto_renew: boolean | null
          created_at: string
          end_date: string | null
          id: string
          notes: string | null
          payment_terms: string | null
          start_date: string | null
          status: string | null
          title: string | null
          type: string | null
          updated_at: string
          value: number | null
          vendor_id: string | null
          vendor_name: string | null
        }
        Insert: {
          auto_renew?: boolean | null
          created_at?: string
          end_date?: string | null
          id?: string
          notes?: string | null
          payment_terms?: string | null
          start_date?: string | null
          status?: string | null
          title?: string | null
          type?: string | null
          updated_at?: string
          value?: number | null
          vendor_id?: string | null
          vendor_name?: string | null
        }
        Update: {
          auto_renew?: boolean | null
          created_at?: string
          end_date?: string | null
          id?: string
          notes?: string | null
          payment_terms?: string | null
          start_date?: string | null
          status?: string | null
          title?: string | null
          type?: string | null
          updated_at?: string
          value?: number | null
          vendor_id?: string | null
          vendor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vendor_contracts_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "facility_vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_escalations: {
        Row: {
          created_at: string
          date: string | null
          deadline: string | null
          description: string | null
          escalation_history: Json | null
          escalation_level: number | null
          id: string
          penalty: string | null
          resolution: string | null
          severity: string | null
          status: string | null
          type: string | null
          updated_at: string
          vendor_id: string | null
          vendor_name: string | null
        }
        Insert: {
          created_at?: string
          date?: string | null
          deadline?: string | null
          description?: string | null
          escalation_history?: Json | null
          escalation_level?: number | null
          id?: string
          penalty?: string | null
          resolution?: string | null
          severity?: string | null
          status?: string | null
          type?: string | null
          updated_at?: string
          vendor_id?: string | null
          vendor_name?: string | null
        }
        Update: {
          created_at?: string
          date?: string | null
          deadline?: string | null
          description?: string | null
          escalation_history?: Json | null
          escalation_level?: number | null
          id?: string
          penalty?: string | null
          resolution?: string | null
          severity?: string | null
          status?: string | null
          type?: string | null
          updated_at?: string
          vendor_id?: string | null
          vendor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vendor_escalations_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "facility_vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_evaluations: {
        Row: {
          created_at: string
          date: string | null
          evaluator: string | null
          id: string
          notes: string | null
          overall_score: number | null
          period: string | null
          recommendation: string | null
          scores: Json | null
          updated_at: string
          vendor_id: string | null
          vendor_name: string | null
        }
        Insert: {
          created_at?: string
          date?: string | null
          evaluator?: string | null
          id?: string
          notes?: string | null
          overall_score?: number | null
          period?: string | null
          recommendation?: string | null
          scores?: Json | null
          updated_at?: string
          vendor_id?: string | null
          vendor_name?: string | null
        }
        Update: {
          created_at?: string
          date?: string | null
          evaluator?: string | null
          id?: string
          notes?: string | null
          overall_score?: number | null
          period?: string | null
          recommendation?: string | null
          scores?: Json | null
          updated_at?: string
          vendor_id?: string | null
          vendor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vendor_evaluations_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "facility_vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_invoices: {
        Row: {
          amount: number | null
          contract_id: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          invoice_number: string | null
          issue_date: string | null
          notes: string | null
          payment_date: string | null
          payment_method: string | null
          payment_ref: string | null
          status: string | null
          tax_amount: number | null
          total_amount: number | null
          updated_at: string
          vendor_id: string | null
          vendor_name: string | null
        }
        Insert: {
          amount?: number | null
          contract_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          invoice_number?: string | null
          issue_date?: string | null
          notes?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_ref?: string | null
          status?: string | null
          tax_amount?: number | null
          total_amount?: number | null
          updated_at?: string
          vendor_id?: string | null
          vendor_name?: string | null
        }
        Update: {
          amount?: number | null
          contract_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          invoice_number?: string | null
          issue_date?: string | null
          notes?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_ref?: string | null
          status?: string | null
          tax_amount?: number | null
          total_amount?: number | null
          updated_at?: string
          vendor_id?: string | null
          vendor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vendor_invoices_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "vendor_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_invoices_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "facility_vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_returns: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          item_name: string
          notes: string | null
          po_number: string | null
          quantity: number
          reason: string | null
          resolution: string | null
          return_type: string
          rma_number: string
          status: string
          total_value: number
          unit_price: number
          updated_at: string
          vendor: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          item_name: string
          notes?: string | null
          po_number?: string | null
          quantity?: number
          reason?: string | null
          resolution?: string | null
          return_type?: string
          rma_number: string
          status?: string
          total_value?: number
          unit_price?: number
          updated_at?: string
          vendor: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          item_name?: string
          notes?: string | null
          po_number?: string | null
          quantity?: number
          reason?: string | null
          resolution?: string | null
          return_type?: string
          rma_number?: string
          status?: string
          total_value?: number
          unit_price?: number
          updated_at?: string
          vendor?: string
        }
        Relationships: []
      }
      vendor_safety_checklists: {
        Row: {
          corrective_actions: string | null
          created_at: string
          date: string | null
          follow_up_date: string | null
          id: string
          inspector: string | null
          items: Json | null
          overall_result: string | null
          updated_at: string
          vendor_id: string | null
          vendor_name: string | null
          work_permit_id: string | null
        }
        Insert: {
          corrective_actions?: string | null
          created_at?: string
          date?: string | null
          follow_up_date?: string | null
          id?: string
          inspector?: string | null
          items?: Json | null
          overall_result?: string | null
          updated_at?: string
          vendor_id?: string | null
          vendor_name?: string | null
          work_permit_id?: string | null
        }
        Update: {
          corrective_actions?: string | null
          created_at?: string
          date?: string | null
          follow_up_date?: string | null
          id?: string
          inspector?: string | null
          items?: Json | null
          overall_result?: string | null
          updated_at?: string
          vendor_id?: string | null
          vendor_name?: string | null
          work_permit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vendor_safety_checklists_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "facility_vendors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_safety_checklists_work_permit_id_fkey"
            columns: ["work_permit_id"]
            isOneToOne: false
            referencedRelation: "vendor_work_permits"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_scorecards: {
        Row: {
          communication_score: number | null
          created_at: string
          delivery_score: number | null
          evaluated_by: string | null
          evaluation_period: string
          id: string
          notes: string | null
          overall_score: number | null
          price_score: number | null
          quality_score: number | null
          recommendation: string | null
          updated_at: string
          vendor_name: string
        }
        Insert: {
          communication_score?: number | null
          created_at?: string
          delivery_score?: number | null
          evaluated_by?: string | null
          evaluation_period: string
          id?: string
          notes?: string | null
          overall_score?: number | null
          price_score?: number | null
          quality_score?: number | null
          recommendation?: string | null
          updated_at?: string
          vendor_name: string
        }
        Update: {
          communication_score?: number | null
          created_at?: string
          delivery_score?: number | null
          evaluated_by?: string | null
          evaluation_period?: string
          id?: string
          notes?: string | null
          overall_score?: number | null
          price_score?: number | null
          quality_score?: number | null
          recommendation?: string | null
          updated_at?: string
          vendor_name?: string
        }
        Relationships: []
      }
      vendor_sla_contracts: {
        Row: {
          availability_target: number | null
          created_at: string
          id: string
          last_review: string | null
          next_review: string | null
          penalty_clause: string | null
          quality_target: number | null
          resolution_time: number | null
          response_time: number | null
          review_frequency: string | null
          updated_at: string
          vendor_id: string | null
        }
        Insert: {
          availability_target?: number | null
          created_at?: string
          id?: string
          last_review?: string | null
          next_review?: string | null
          penalty_clause?: string | null
          quality_target?: number | null
          resolution_time?: number | null
          response_time?: number | null
          review_frequency?: string | null
          updated_at?: string
          vendor_id?: string | null
        }
        Update: {
          availability_target?: number | null
          created_at?: string
          id?: string
          last_review?: string | null
          next_review?: string | null
          penalty_clause?: string | null
          quality_target?: number | null
          resolution_time?: number | null
          response_time?: number | null
          review_frequency?: string | null
          updated_at?: string
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vendor_sla_contracts_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "facility_vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_work_permits: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          end_date: string | null
          facility: string | null
          id: string
          location: string | null
          notes: string | null
          precautions: Json | null
          risks: Json | null
          safety_check_completed: boolean | null
          scope: string | null
          start_date: string | null
          status: string | null
          supervisor: string | null
          updated_at: string
          vendor_id: string | null
          vendor_name: string | null
          workers: number | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          end_date?: string | null
          facility?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          precautions?: Json | null
          risks?: Json | null
          safety_check_completed?: boolean | null
          scope?: string | null
          start_date?: string | null
          status?: string | null
          supervisor?: string | null
          updated_at?: string
          vendor_id?: string | null
          vendor_name?: string | null
          workers?: number | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          end_date?: string | null
          facility?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          precautions?: Json | null
          risks?: Json | null
          safety_check_completed?: boolean | null
          scope?: string | null
          start_date?: string | null
          status?: string | null
          supervisor?: string | null
          updated_at?: string
          vendor_id?: string | null
          vendor_name?: string | null
          workers?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "vendor_work_permits_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "facility_vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      visit_evaluations: {
        Row: {
          best_aspect: string | null
          created_at: string
          evaluation_number: string
          id: string
          organization_rating: number | null
          overall_rating: number | null
          presentation_rating: number | null
          programs_rating: number | null
          reception_rating: number | null
          status: string
          submitted_at: string | null
          suggestions: string | null
          team_rating: number | null
          updated_at: string
          visitor_id: string | null
        }
        Insert: {
          best_aspect?: string | null
          created_at?: string
          evaluation_number: string
          id?: string
          organization_rating?: number | null
          overall_rating?: number | null
          presentation_rating?: number | null
          programs_rating?: number | null
          reception_rating?: number | null
          status?: string
          submitted_at?: string | null
          suggestions?: string | null
          team_rating?: number | null
          updated_at?: string
          visitor_id?: string | null
        }
        Update: {
          best_aspect?: string | null
          created_at?: string
          evaluation_number?: string
          id?: string
          organization_rating?: number | null
          overall_rating?: number | null
          presentation_rating?: number | null
          programs_rating?: number | null
          reception_rating?: number | null
          status?: string
          submitted_at?: string | null
          suggestions?: string | null
          team_rating?: number | null
          updated_at?: string
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visit_evaluations_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: false
            referencedRelation: "visitors"
            referencedColumns: ["id"]
          },
        ]
      }
      visit_feedback: {
        Row: {
          best_aspect: string | null
          best_aspect_choice: string | null
          communication_rating: number | null
          created_at: string
          facility_rating: number | null
          feedback_number: string
          id: string
          interest_areas: Json | null
          nps_score: number | null
          organization_rating: number | null
          overall_rating: number | null
          presentation_rating: number | null
          programs_rating: number | null
          reception_rating: number | null
          status: string
          submitted_at: string | null
          suggestions: string | null
          support_likelihood: string | null
          team_rating: number | null
          updated_at: string
          visit_id: string
        }
        Insert: {
          best_aspect?: string | null
          best_aspect_choice?: string | null
          communication_rating?: number | null
          created_at?: string
          facility_rating?: number | null
          feedback_number: string
          id?: string
          interest_areas?: Json | null
          nps_score?: number | null
          organization_rating?: number | null
          overall_rating?: number | null
          presentation_rating?: number | null
          programs_rating?: number | null
          reception_rating?: number | null
          status?: string
          submitted_at?: string | null
          suggestions?: string | null
          support_likelihood?: string | null
          team_rating?: number | null
          updated_at?: string
          visit_id: string
        }
        Update: {
          best_aspect?: string | null
          best_aspect_choice?: string | null
          communication_rating?: number | null
          created_at?: string
          facility_rating?: number | null
          feedback_number?: string
          id?: string
          interest_areas?: Json | null
          nps_score?: number | null
          organization_rating?: number | null
          overall_rating?: number | null
          presentation_rating?: number | null
          programs_rating?: number | null
          reception_rating?: number | null
          status?: string
          submitted_at?: string | null
          suggestions?: string | null
          support_likelihood?: string | null
          team_rating?: number | null
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visit_feedback_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      visit_results: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          closure_notes: string | null
          created_at: string
          donation_amount: number | null
          follow_up_date: string | null
          follow_up_notes: string | null
          id: string
          interest_level: string | null
          partnership_type: string | null
          updated_at: string
          visit_id: string
          visit_result: string
          wants_donation: boolean | null
          wants_partnership: boolean | null
          wants_volunteer: boolean | null
        }
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          closure_notes?: string | null
          created_at?: string
          donation_amount?: number | null
          follow_up_date?: string | null
          follow_up_notes?: string | null
          id?: string
          interest_level?: string | null
          partnership_type?: string | null
          updated_at?: string
          visit_id: string
          visit_result: string
          wants_donation?: boolean | null
          wants_partnership?: boolean | null
          wants_volunteer?: boolean | null
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          closure_notes?: string | null
          created_at?: string
          donation_amount?: number | null
          follow_up_date?: string | null
          follow_up_notes?: string | null
          id?: string
          interest_level?: string | null
          partnership_type?: string | null
          updated_at?: string
          visit_id?: string
          visit_result?: string
          wants_donation?: boolean | null
          wants_partnership?: boolean | null
          wants_volunteer?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "visit_results_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      visit_schedules: {
        Row: {
          confirmation_sent: boolean | null
          created_at: string
          created_by: string | null
          duration_minutes: number | null
          enable_reminder: boolean | null
          escort_employee: string | null
          id: string
          notes: string | null
          qr_code: string | null
          reminder_sent: boolean | null
          responsible_department: string | null
          schedule_number: string
          sections_to_visit: Json | null
          start_time: string | null
          status: string
          tour_date: string
          updated_at: string
          visitor_count: number | null
          visitor_id: string | null
        }
        Insert: {
          confirmation_sent?: boolean | null
          created_at?: string
          created_by?: string | null
          duration_minutes?: number | null
          enable_reminder?: boolean | null
          escort_employee?: string | null
          id?: string
          notes?: string | null
          qr_code?: string | null
          reminder_sent?: boolean | null
          responsible_department?: string | null
          schedule_number: string
          sections_to_visit?: Json | null
          start_time?: string | null
          status?: string
          tour_date?: string
          updated_at?: string
          visitor_count?: number | null
          visitor_id?: string | null
        }
        Update: {
          confirmation_sent?: boolean | null
          created_at?: string
          created_by?: string | null
          duration_minutes?: number | null
          enable_reminder?: boolean | null
          escort_employee?: string | null
          id?: string
          notes?: string | null
          qr_code?: string | null
          reminder_sent?: boolean | null
          responsible_department?: string | null
          schedule_number?: string
          sections_to_visit?: Json | null
          start_time?: string | null
          status?: string
          tour_date?: string
          updated_at?: string
          visitor_count?: number | null
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visit_schedules_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: false
            referencedRelation: "visitors"
            referencedColumns: ["id"]
          },
        ]
      }
      visitor_interactions: {
        Row: {
          attachments: Json | null
          channel: string | null
          content: string | null
          created_at: string
          follow_up_date: string | null
          follow_up_required: boolean | null
          follow_up_status: string | null
          id: string
          interaction_date: string
          interaction_type: string
          performed_by: string | null
          subject: string | null
          updated_at: string
          visit_id: string | null
          visitor_id: string
        }
        Insert: {
          attachments?: Json | null
          channel?: string | null
          content?: string | null
          created_at?: string
          follow_up_date?: string | null
          follow_up_required?: boolean | null
          follow_up_status?: string | null
          id?: string
          interaction_date?: string
          interaction_type?: string
          performed_by?: string | null
          subject?: string | null
          updated_at?: string
          visit_id?: string | null
          visitor_id: string
        }
        Update: {
          attachments?: Json | null
          channel?: string | null
          content?: string | null
          created_at?: string
          follow_up_date?: string | null
          follow_up_required?: boolean | null
          follow_up_status?: string | null
          id?: string
          interaction_date?: string
          interaction_type?: string
          performed_by?: string | null
          subject?: string | null
          updated_at?: string
          visit_id?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visitor_interactions_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitor_interactions_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: false
            referencedRelation: "visitors"
            referencedColumns: ["id"]
          },
        ]
      }
      visitors: {
        Row: {
          arrival_time: string | null
          badge_number: string | null
          business_card_url: string | null
          closure_notes: string | null
          companion_count: number | null
          companion_details: Json | null
          created_at: string
          created_by: string | null
          departure_time: string | null
          email: string | null
          escort_department: string | null
          escort_employee: string | null
          facility: string
          host_department: string | null
          host_name: string
          host_phone: string | null
          id: string
          id_number: string | null
          id_type: string | null
          interest_level: string | null
          is_vip: boolean | null
          job_title: string | null
          name: string
          needs_tour: boolean | null
          notes: string | null
          organization: string | null
          phone: string | null
          photo_url: string | null
          purpose: string
          status: string
          updated_at: string
          vehicle_plate: string | null
          visit_date: string
          visit_end_time: string | null
          visit_result: string | null
          visit_sections: Json | null
          visit_start_time: string | null
          visit_time: string | null
          visitor_number: string
          visitor_type: string | null
          wants_donation: boolean | null
          wants_partnership: boolean | null
          wants_volunteer: boolean | null
        }
        Insert: {
          arrival_time?: string | null
          badge_number?: string | null
          business_card_url?: string | null
          closure_notes?: string | null
          companion_count?: number | null
          companion_details?: Json | null
          created_at?: string
          created_by?: string | null
          departure_time?: string | null
          email?: string | null
          escort_department?: string | null
          escort_employee?: string | null
          facility?: string
          host_department?: string | null
          host_name: string
          host_phone?: string | null
          id?: string
          id_number?: string | null
          id_type?: string | null
          interest_level?: string | null
          is_vip?: boolean | null
          job_title?: string | null
          name: string
          needs_tour?: boolean | null
          notes?: string | null
          organization?: string | null
          phone?: string | null
          photo_url?: string | null
          purpose: string
          status?: string
          updated_at?: string
          vehicle_plate?: string | null
          visit_date?: string
          visit_end_time?: string | null
          visit_result?: string | null
          visit_sections?: Json | null
          visit_start_time?: string | null
          visit_time?: string | null
          visitor_number: string
          visitor_type?: string | null
          wants_donation?: boolean | null
          wants_partnership?: boolean | null
          wants_volunteer?: boolean | null
        }
        Update: {
          arrival_time?: string | null
          badge_number?: string | null
          business_card_url?: string | null
          closure_notes?: string | null
          companion_count?: number | null
          companion_details?: Json | null
          created_at?: string
          created_by?: string | null
          departure_time?: string | null
          email?: string | null
          escort_department?: string | null
          escort_employee?: string | null
          facility?: string
          host_department?: string | null
          host_name?: string
          host_phone?: string | null
          id?: string
          id_number?: string | null
          id_type?: string | null
          interest_level?: string | null
          is_vip?: boolean | null
          job_title?: string | null
          name?: string
          needs_tour?: boolean | null
          notes?: string | null
          organization?: string | null
          phone?: string | null
          photo_url?: string | null
          purpose?: string
          status?: string
          updated_at?: string
          vehicle_plate?: string | null
          visit_date?: string
          visit_end_time?: string | null
          visit_result?: string | null
          visit_sections?: Json | null
          visit_start_time?: string | null
          visit_time?: string | null
          visitor_number?: string
          visitor_type?: string | null
          wants_donation?: boolean | null
          wants_partnership?: boolean | null
          wants_volunteer?: boolean | null
        }
        Relationships: []
      }
      visits: {
        Row: {
          arrival_time: string | null
          badge_number: string | null
          companion_count: number | null
          companion_details: Json | null
          created_at: string
          created_by: string | null
          departure_time: string | null
          escort_department: string | null
          escort_employee: string | null
          facility: string
          host_department: string | null
          host_name: string
          host_phone: string | null
          id: string
          needs_tour: boolean | null
          notes: string | null
          purpose: string
          status: string
          updated_at: string
          vehicle_plate: string | null
          visit_date: string
          visit_end_time: string | null
          visit_number: string
          visit_sections: Json | null
          visit_start_time: string | null
          visit_time: string | null
          visitor_id: string
        }
        Insert: {
          arrival_time?: string | null
          badge_number?: string | null
          companion_count?: number | null
          companion_details?: Json | null
          created_at?: string
          created_by?: string | null
          departure_time?: string | null
          escort_department?: string | null
          escort_employee?: string | null
          facility?: string
          host_department?: string | null
          host_name: string
          host_phone?: string | null
          id?: string
          needs_tour?: boolean | null
          notes?: string | null
          purpose: string
          status?: string
          updated_at?: string
          vehicle_plate?: string | null
          visit_date?: string
          visit_end_time?: string | null
          visit_number: string
          visit_sections?: Json | null
          visit_start_time?: string | null
          visit_time?: string | null
          visitor_id: string
        }
        Update: {
          arrival_time?: string | null
          badge_number?: string | null
          companion_count?: number | null
          companion_details?: Json | null
          created_at?: string
          created_by?: string | null
          departure_time?: string | null
          escort_department?: string | null
          escort_employee?: string | null
          facility?: string
          host_department?: string | null
          host_name?: string
          host_phone?: string | null
          id?: string
          needs_tour?: boolean | null
          notes?: string | null
          purpose?: string
          status?: string
          updated_at?: string
          vehicle_plate?: string | null
          visit_date?: string
          visit_end_time?: string | null
          visit_number?: string
          visit_sections?: Json | null
          visit_start_time?: string | null
          visit_time?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: false
            referencedRelation: "visitors"
            referencedColumns: ["id"]
          },
        ]
      }
      warehouse_zones: {
        Row: {
          aisles: number | null
          capacity: number
          created_at: string
          current_load: number | null
          id: string
          name: string
          shelves_per_aisle: number | null
          temperature: string | null
          type: string
          updated_at: string
          warehouse_id: string
        }
        Insert: {
          aisles?: number | null
          capacity?: number
          created_at?: string
          current_load?: number | null
          id?: string
          name: string
          shelves_per_aisle?: number | null
          temperature?: string | null
          type?: string
          updated_at?: string
          warehouse_id: string
        }
        Update: {
          aisles?: number | null
          capacity?: number
          created_at?: string
          current_load?: number | null
          id?: string
          name?: string
          shelves_per_aisle?: number | null
          temperature?: string | null
          type?: string
          updated_at?: string
          warehouse_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "warehouse_zones_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      warehouses: {
        Row: {
          area: number | null
          capacity: number
          created_at: string
          id: string
          item_count: number | null
          last_inspection: string | null
          location: string | null
          manager: string | null
          manager_phone: string | null
          name: string
          notes: string | null
          operating_hours: string | null
          shelves: number | null
          status: string
          type: string
          updated_at: string
          utilization: number | null
        }
        Insert: {
          area?: number | null
          capacity?: number
          created_at?: string
          id?: string
          item_count?: number | null
          last_inspection?: string | null
          location?: string | null
          manager?: string | null
          manager_phone?: string | null
          name: string
          notes?: string | null
          operating_hours?: string | null
          shelves?: number | null
          status?: string
          type?: string
          updated_at?: string
          utilization?: number | null
        }
        Update: {
          area?: number | null
          capacity?: number
          created_at?: string
          id?: string
          item_count?: number | null
          last_inspection?: string | null
          location?: string | null
          manager?: string | null
          manager_phone?: string | null
          name?: string
          notes?: string | null
          operating_hours?: string | null
          shelves?: number | null
          status?: string
          type?: string
          updated_at?: string
          utilization?: number | null
        }
        Relationships: []
      }
      waste_records: {
        Row: {
          contractor: string | null
          created_at: string | null
          date: string | null
          disposal_method: string | null
          facility: string | null
          id: string
          notes: string | null
          quantity: number | null
          type: string | null
          unit: string | null
          updated_at: string | null
        }
        Insert: {
          contractor?: string | null
          created_at?: string | null
          date?: string | null
          disposal_method?: string | null
          facility?: string | null
          id?: string
          notes?: string | null
          quantity?: number | null
          type?: string | null
          unit?: string | null
          updated_at?: string | null
        }
        Update: {
          contractor?: string | null
          created_at?: string | null
          date?: string | null
          disposal_method?: string | null
          facility?: string | null
          id?: string
          notes?: string | null
          quantity?: number | null
          type?: string | null
          unit?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin_or_manager: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "manager" | "supervisor" | "user" | "viewer"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "manager", "supervisor", "user", "viewer"],
    },
  },
} as const
