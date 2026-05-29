-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create tables

-- Users table (extends Supabase auth.users)
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Clients table
CREATE TABLE public.clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Articles (Inventory) table
CREATE TABLE public.articles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0,
  stock_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Bills table
CREATE TYPE bill_status AS ENUM ('Draft', 'Finalized');

CREATE TABLE public.bills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  status bill_status NOT NULL DEFAULT 'Draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Bill Items table
CREATE TABLE public.bill_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bill_id UUID NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
  article_id UUID REFERENCES public.articles(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price DECIMAL(10, 2) NOT NULL DEFAULT 0,
  subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0
);

-- Enable Row Level Security
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_items ENABLE ROW LEVEL SECURITY;

-- Create Policies

-- Users policies
CREATE POLICY "Users can view own profile" 
ON public.users FOR SELECT 
USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" 
ON public.users FOR UPDATE 
USING (auth.uid() = id);

-- Trigger to automatically create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Clients policies
CREATE POLICY "Users can view own clients" 
ON public.clients FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own clients" 
ON public.clients FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own clients" 
ON public.clients FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own clients" 
ON public.clients FOR DELETE 
USING (auth.uid() = user_id);

-- Articles policies
CREATE POLICY "Users can view own articles" 
ON public.articles FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own articles" 
ON public.articles FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own articles" 
ON public.articles FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own articles" 
ON public.articles FOR DELETE 
USING (auth.uid() = user_id);

-- Bills policies
CREATE POLICY "Users can view own bills" 
ON public.bills FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own bills" 
ON public.bills FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own bills" 
ON public.bills FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own bills" 
ON public.bills FOR DELETE 
USING (auth.uid() = user_id);

-- Bill Items policies
-- For bill items, we need to join with bills to check user_id
CREATE POLICY "Users can view own bill items" 
ON public.bill_items FOR SELECT 
USING (EXISTS (SELECT 1 FROM public.bills WHERE id = bill_id AND user_id = auth.uid()));

CREATE POLICY "Users can insert own bill items" 
ON public.bill_items FOR INSERT 
WITH CHECK (EXISTS (SELECT 1 FROM public.bills WHERE id = bill_id AND user_id = auth.uid()));

CREATE POLICY "Users can update own bill items" 
ON public.bill_items FOR UPDATE 
USING (EXISTS (SELECT 1 FROM public.bills WHERE id = bill_id AND user_id = auth.uid()));

CREATE POLICY "Users can delete own bill items" 
ON public.bill_items FOR DELETE 
USING (EXISTS (SELECT 1 FROM public.bills WHERE id = bill_id AND user_id = auth.uid()));
