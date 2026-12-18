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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      appointment_messages: {
        Row: {
          appointment_id: string
          body: string
          created_at: string
          delivered_at: string | null
          id: string
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          body: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          appointment_id?: string
          body?: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: []
      }
      appointment_transfers: {
        Row: {
          appointment_id: string
          created_at: string
          from_doctor_id: string
          id: string
          new_scheduled_at: string
          note: string | null
          previous_scheduled_at: string
          to_doctor_id: string
          transferred_by: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          created_at?: string
          from_doctor_id: string
          id?: string
          new_scheduled_at: string
          note?: string | null
          previous_scheduled_at: string
          to_doctor_id: string
          transferred_by: string
        }
        Update: {
          appointment_id?: string
          created_at?: string
          from_doctor_id?: string
          id?: string
          new_scheduled_at?: string
          note?: string | null
          previous_scheduled_at?: string
          to_doctor_id?: string
          transferred_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_transfers_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_transfers_from_doctor_id_fkey"
            columns: ["from_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_transfers_from_doctor_id_fkey"
            columns: ["from_doctor_id"]
            isOneToOne: false
            referencedRelation: "public_doctor_directory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_transfers_to_doctor_id_fkey"
            columns: ["to_doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_transfers_to_doctor_id_fkey"
            columns: ["to_doctor_id"]
            isOneToOne: false
            referencedRelation: "public_doctor_directory"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          created_at: string
          doctor_id: string
          doctor_notes: string | null
          id: string
          meeting_link: string | null
          patient_id: string
          reason: string | null
          scheduled_at: string
          status: Database["public"]["Enums"]["appointment_status"]
          token_number: number | null
          updated_at: string
          visit_type: Database["public"]["Enums"]["appointment_visit_type"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doctor_id: string
          doctor_notes?: string | null
          id?: string
          meeting_link?: string | null
          patient_id: string
          reason?: string | null
          scheduled_at: string
          status?: Database["public"]["Enums"]["appointment_status"]
          token_number?: number | null
          updated_at?: string
          visit_type?: Database["public"]["Enums"]["appointment_visit_type"]
        }
        Update: {
          created_at?: string
          doctor_id?: string
          doctor_notes?: string | null
          id?: string
          meeting_link?: string | null
          patient_id?: string
          reason?: string | null
          scheduled_at?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          token_number?: number | null
          updated_at?: string
          visit_type?: Database["public"]["Enums"]["appointment_visit_type"]
        }
        Relationships: [
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "public_doctor_directory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          author_credentials: string | null
          author_name: string
          category: string
          content: string
          created_at: string
          excerpt: string | null
          faqs: NonNullable<Json>
          featured_image: string | null
          focus_keyword: string | null
          id: string
          meta_description: string | null
          meta_title: string | null
          published: boolean
          published_at: string | null
          reading_time: number
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_credentials?: string | null
          author_name?: string
          category?: string
          content?: string
          created_at?: string
          excerpt?: string | null
          faqs?: NonNullable<Json>
          featured_image?: string | null
          focus_keyword?: string | null
          id?: string
          meta_description?: string | null
          meta_title?: string | null
          published?: boolean
          published_at?: string | null
          reading_time?: number
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          author_credentials?: string | null
          author_name?: string
          category?: string
          content?: string
          created_at?: string
          excerpt?: string | null
          faqs?: NonNullable<Json>
          featured_image?: string | null
          focus_keyword?: string | null
          id?: string
          meta_description?: string | null
          meta_title?: string | null
          published?: boolean
          published_at?: string | null
          reading_time?: number
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      doctor_date_overrides: {
        Row: {
          created_at: string
          doctor_id: string
          end_time: string | null
          id: string
          kind: string
          note: string | null
          override_date: string
          start_time: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doctor_id: string
          end_time?: string | null
          id?: string
          kind: string
          note?: string | null
          override_date: string
          start_time?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          doctor_id?: string
          end_time?: string | null
          id?: string
          kind?: string
          note?: string | null
          override_date?: string
          start_time?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      doctor_payment_methods: {
        Row: {
          created_at: string
          doctor_id: string
          payment_qr_url: string | null
          updated_at: string
          upi_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doctor_id: string
          payment_qr_url?: string | null
          updated_at?: string
          upi_id?: string | null
        }
        Update: {
          created_at?: string
          doctor_id?: string
          payment_qr_url?: string | null
          updated_at?: string
          upi_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "doctor_payment_methods_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: true
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_payment_methods_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: true
            referencedRelation: "public_doctor_directory"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_reviews: {
        Row: {
          comment: string | null
          created_at: string
          doctor_id: string
          id: string
          patient_user_id: string
          rating: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          doctor_id: string
          id?: string
          patient_user_id: string
          rating: number
          updated_at?: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          doctor_id?: string
          id?: string
          patient_user_id?: string
          rating?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_reviews_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_reviews_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "public_doctor_directory"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_weekly_hours: {
        Row: {
          created_at: string
          day_of_week: number
          doctor_id: string
          end_time: string
          id: string
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_of_week: number
          doctor_id: string
          end_time: string
          id?: string
          start_time: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          doctor_id?: string
          end_time?: string
          id?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      doctors: {
        Row: {
          address: string | null
          bio: string | null
          clinic_map_url: string | null
          clinic_visit_hours: string | null
          consultation_fee: number | null
          created_at: string
          current_serving_token: number
          experience_years: number | null
          facebook_url: string | null
          id: string
          instagram_url: string | null
          mci_verified: boolean
          photo_url: string | null
          qualifications: string
          queue_date: string | null
          registration_no: string
          slot_minutes: number
          specialty: string | null
          status: Database["public"]["Enums"]["doctor_status"]
          updated_at: string
          user_id: string
          whatsapp_phone: string | null
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          bio?: string | null
          clinic_map_url?: string | null
          clinic_visit_hours?: string | null
          consultation_fee?: number | null
          created_at?: string
          current_serving_token?: number
          experience_years?: number | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          mci_verified?: boolean
          photo_url?: string | null
          qualifications: string
          queue_date?: string | null
          registration_no: string
          slot_minutes?: number
          specialty?: string | null
          status?: Database["public"]["Enums"]["doctor_status"]
          updated_at?: string
          user_id: string
          whatsapp_phone?: string | null
          youtube_url?: string | null
        }
        Update: {
          address?: string | null
          bio?: string | null
          clinic_map_url?: string | null
          clinic_visit_hours?: string | null
          consultation_fee?: number | null
          created_at?: string
          current_serving_token?: number
          experience_years?: number | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          mci_verified?: boolean
          photo_url?: string | null
          qualifications?: string
          queue_date?: string | null
          registration_no?: string
          slot_minutes?: number
          specialty?: string | null
          status?: Database["public"]["Enums"]["doctor_status"]
          updated_at?: string
          user_id?: string
          whatsapp_phone?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      hospital_appointments: {
        Row: {
          created_at: string
          hospital_id: string
          hospital_note: string | null
          id: string
          patient_user_id: string
          reason: string | null
          scheduled_at: string
          status: Database["public"]["Enums"]["appointment_status"]
          submission_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hospital_id: string
          hospital_note?: string | null
          id?: string
          patient_user_id: string
          reason?: string | null
          scheduled_at: string
          status?: Database["public"]["Enums"]["appointment_status"]
          submission_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          hospital_id?: string
          hospital_note?: string | null
          id?: string
          patient_user_id?: string
          reason?: string | null
          scheduled_at?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          submission_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_appointments_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_appointments_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "hospital_doctor_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_doctor_hours: {
        Row: {
          created_at: string
          day_of_week: number
          end_time: string
          hospital_id: string
          id: string
          start_time: string
          submission_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_of_week: number
          end_time: string
          hospital_id: string
          id?: string
          start_time: string
          submission_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          end_time?: string
          hospital_id?: string
          id?: string
          start_time?: string
          submission_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_doctor_hours_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_doctor_hours_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "hospital_doctor_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_doctor_submissions: {
        Row: {
          admin_note: string | null
          bio: string | null
          consultation_fee: number | null
          created_at: string
          experience_years: number | null
          full_name: string
          hospital_id: string
          id: string
          phone: string | null
          photo_url: string | null
          qualifications: string
          registration_no: string | null
          slot_minutes: number
          specialty: string | null
          status: Database["public"]["Enums"]["doctor_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          bio?: string | null
          consultation_fee?: number | null
          created_at?: string
          experience_years?: number | null
          full_name: string
          hospital_id: string
          id?: string
          phone?: string | null
          photo_url?: string | null
          qualifications: string
          registration_no?: string | null
          slot_minutes?: number
          specialty?: string | null
          status?: Database["public"]["Enums"]["doctor_status"]
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          bio?: string | null
          consultation_fee?: number | null
          created_at?: string
          experience_years?: number | null
          full_name?: string
          hospital_id?: string
          id?: string
          phone?: string | null
          photo_url?: string | null
          qualifications?: string
          registration_no?: string | null
          slot_minutes?: number
          specialty?: string | null
          status?: Database["public"]["Enums"]["doctor_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_doctor_submissions_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_doctors: {
        Row: {
          created_at: string
          doctor_id: string
          hospital_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doctor_id: string
          hospital_id: string
          id?: string
        }
        Update: {
          created_at?: string
          doctor_id?: string
          hospital_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_doctors_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_doctors_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "public_doctor_directory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_doctors_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_social_posts: {
        Row: {
          caption: string | null
          created_at: string
          hospital_id: string
          id: string
          platform: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          hospital_id: string
          id?: string
          platform?: string
          updated_at?: string
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          hospital_id?: string
          id?: string
          platform?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_social_posts_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      hospitals: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          description: string | null
          email: string | null
          facebook_url: string | null
          id: string
          instagram_url: string | null
          kind: string
          logo_url: string | null
          name: string
          owner_user_id: string
          phone: string | null
          status: Database["public"]["Enums"]["hospital_status"]
          updated_at: string
          website: string | null
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          kind?: string
          logo_url?: string | null
          name: string
          owner_user_id: string
          phone?: string | null
          status?: Database["public"]["Enums"]["hospital_status"]
          updated_at?: string
          website?: string | null
          youtube_url?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          kind?: string
          logo_url?: string | null
          name?: string
          owner_user_id?: string
          phone?: string | null
          status?: Database["public"]["Enums"]["hospital_status"]
          updated_at?: string
          website?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
      job_posts: {
        Row: {
          apply_link: string | null
          college: string
          created_at: string
          details: string | null
          id: string
          last_date: string | null
          location: string | null
          post_type: string
          published: boolean
          specialty: string | null
          stipend: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apply_link?: string | null
          college: string
          created_at?: string
          details?: string | null
          id?: string
          last_date?: string | null
          location?: string | null
          post_type?: string
          published?: boolean
          specialty?: string | null
          stipend?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          apply_link?: string | null
          college?: string
          created_at?: string
          details?: string | null
          id?: string
          last_date?: string | null
          location?: string | null
          post_type?: string
          published?: boolean
          specialty?: string | null
          stipend?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read: boolean
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      patient_documents: {
        Row: {
          created_at: string
          file_path: string
          id: string
          kind: Database["public"]["Enums"]["patient_document_kind"]
          label: string | null
          mime_type: string | null
          notes: string | null
          patient_id: string
          size_bytes: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_path: string
          id?: string
          kind?: Database["public"]["Enums"]["patient_document_kind"]
          label?: string | null
          mime_type?: string | null
          notes?: string | null
          patient_id: string
          size_bytes?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          file_path?: string
          id?: string
          kind?: Database["public"]["Enums"]["patient_document_kind"]
          label?: string | null
          mime_type?: string | null
          notes?: string | null
          patient_id?: string
          size_bytes?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_documents_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address: string | null
          allergies: string | null
          blood_group: string | null
          chronic_conditions: string | null
          created_at: string
          current_medications: string | null
          date_of_birth: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          gender: string | null
          height_cm: number | null
          id: string
          medical_history: string | null
          updated_at: string
          user_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          allergies?: string | null
          blood_group?: string | null
          chronic_conditions?: string | null
          created_at?: string
          current_medications?: string | null
          date_of_birth?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          gender?: string | null
          height_cm?: number | null
          id?: string
          medical_history?: string | null
          updated_at?: string
          user_id: string
          weight_kg?: number | null
        }
        Update: {
          address?: string | null
          allergies?: string | null
          blood_group?: string | null
          chronic_conditions?: string | null
          created_at?: string
          current_medications?: string | null
          date_of_birth?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          gender?: string | null
          height_cm?: number | null
          id?: string
          medical_history?: string | null
          updated_at?: string
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      prescriptions: {
        Row: {
          appointment_id: string | null
          attachment_url: string | null
          created_at: string
          diagnosis: string | null
          doctor_id: string
          id: string
          issued_at: string
          medications: NonNullable<Json>
          notes: string | null
          patient_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          attachment_url?: string | null
          created_at?: string
          diagnosis?: string | null
          doctor_id: string
          id?: string
          issued_at?: string
          medications?: NonNullable<Json>
          notes?: string | null
          patient_id: string
        }
        Update: {
          appointment_id?: string | null
          attachment_url?: string | null
          created_at?: string
          diagnosis?: string | null
          doctor_id?: string
          id?: string
          issued_at?: string
          medications?: NonNullable<Json>
          notes?: string | null
          patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "public_doctor_directory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      seo_checks: {
        Row: {
          checked_at: string
          gsc_coverage: string | null
          gsc_rich_results: Json | null
          gsc_verdict: string | null
          http_status: number | null
          id: string
          jsonld_count: number | null
          jsonld_errors: string | null
          jsonld_types: string[] | null
          jsonld_valid: boolean | null
          last_crawl: string | null
          notes: string | null
          run_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          gsc_coverage?: string | null
          gsc_rich_results?: Json | null
          gsc_verdict?: string | null
          http_status?: number | null
          id?: string
          jsonld_count?: number | null
          jsonld_errors?: string | null
          jsonld_types?: string[] | null
          jsonld_valid?: boolean | null
          last_crawl?: string | null
          notes?: string | null
          run_id: string
          url: string
        }
        Update: {
          checked_at?: string
          gsc_coverage?: string | null
          gsc_rich_results?: Json | null
          gsc_verdict?: string | null
          http_status?: number | null
          id?: string
          jsonld_count?: number | null
          jsonld_errors?: string | null
          jsonld_types?: string[] | null
          jsonld_valid?: boolean | null
          last_crawl?: string | null
          notes?: string | null
          run_id?: string
          url?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: boolean
          instagram_posts: string[]
          instagram_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          instagram_posts?: string[]
          instagram_url?: string | null
          updated_at?: string
        }
        Update: {
          id?: boolean
          instagram_posts?: string[]
          instagram_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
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
        ComputedFields: never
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
    }
    Views: {
      public_doctor_directory: {
        Row: {
          address: string | null
          bio: string | null
          consultation_fee: number | null
          full_name: string | null
          id: string | null
          photo_url: string | null
          qualifications: string | null
          registration_no: string | null
          slot_minutes: number | null
          specialty: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      admin_transfer_appointment: {
        Args: {
          _appointment_id: string
          _new_doctor_id: string
          _new_scheduled_at: string
          _note?: string
        }
        Returns: undefined
      }
      call_next_token: {
        Args: { _target_date?: string }
        Returns: {
          current_serving: number
          queue_day: string
        }[]
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      doctor_public_reviews: {
        Args: { _doctor: string }
        Returns: {
          comment: string
          created_at: string
          doctor_id: string
          id: string
          rating: number
        }[]
      }
      doctor_review_stats: {
        Args: { _doctor_ids: string[] }
        Returns: {
          avg_rating: number
          doctor_id: string
          review_count: number
        }[]
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_my_roles: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"][]
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      my_doctor_review: {
        Args: { _doctor: string }
        Returns: {
          comment: string
          id: string
          rating: number
        }[]
      }
      patient_had_appointment_with_doctor: {
        Args: { _doctor: string; _user: string }
        Returns: boolean
      }
      public_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          appointments_count: number
          doctors_count: number
          patients_count: number
        }[]
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      reset_token_queue: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "doctor" | "patient"
      appointment_status: "pending" | "confirmed" | "completed" | "cancelled"
      appointment_visit_type: "online" | "clinic"
      doctor_status: "pending" | "approved" | "suspended"
      hospital_status: "pending" | "approved" | "suspended"
      patient_document_kind:
        | "old_prescription"
        | "lab_report"
        | "medicine_photo"
        | "other"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["admin", "doctor", "patient"],
      appointment_status: ["pending", "confirmed", "completed", "cancelled"],
      appointment_visit_type: ["online", "clinic"],
      doctor_status: ["pending", "approved", "suspended"],
      hospital_status: ["pending", "approved", "suspended"],
      patient_document_kind: [
        "old_prescription",
        "lab_report",
        "medicine_photo",
        "other",
      ],
    },
  },
} as const
